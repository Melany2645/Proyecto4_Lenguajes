import http from "node:http";
import { Server } from "socket.io";
import { crearApp } from "./app.js";
import { registrarSala } from "./sockets/lobbyJuego.js";
import { GeneradorDeIds } from "./servicios/GeneradorDeIds.js";
import { MonitorExpiracion } from "./servicios/MonitorExpiracion.js";
import { RegistroNickmanes as RegistroNicknames } from "./servicios/RegistroNicknames.js";
import { PartidaManager } from "./servicios/PartidaManager.js";
import { ControladorJuego } from "./services/ControladorJuego.js";
import { RegistroRanking } from "./services/RegistroRanking.js"; 

/**
 * F: Unir todas las piezas del servidor.
 * E: config.
 * S: objeto.
 * R: No abre el puerto hasta que se llame iniciar().
 */
export function crearServidor(config) {

  const registry = new RegistroNicknames(config.nickname);

  const manager = new PartidaManager({
    config,
    generadorId: new GeneradorDeIds(6),
  });

  const registroRanking = new RegistroRanking();

  // Controlador de las partidas en ejecucion.
  const controladorJuego = new ControladorJuego(config, manager, registroRanking); 

  const app = crearApp({ config, registry, manager, registroRanking }); 

  const httpServer = http.createServer(app);

  const origenes = config.servidor.origenesPermitidos;

  const io = new Server(httpServer, {
    cors: {
      origin: origenes.includes("*") ? true : origenes
    },
  });

  // Conectar el controlador del juego con Socket.IO.
  controladorJuego.conectarSocket(io);

  registrarSala(io, {
    registry,
    manager,
    controladorJuego
  });

  const monitor = new MonitorExpiracion({
    manager,
    intervaloMs: config.partida.intervaloMonitorMs,
  });

  return {

    app,
    httpServer,
    io,
    registry,
    manager,
    monitor,
    controladorJuego,
    registroRanking, 

    /**
     * F: Abrir el puerto y arrancar el monitor de expiracion.
     * E: Puerto.
     * S: Promise con el puerto efectivo.
     * R: Rechaza la promesa si el puerto esta ocupado.
     */
    iniciar(puerto = config.servidor.puerto) {

      return new Promise((resolve, reject) => {

        httpServer.once("error", reject);

        httpServer.listen(puerto, () => {

          httpServer.off("error", reject);

          monitor.iniciar();

          resolve(httpServer.address().port);

        });

      });

    },

    /**
     * F: Apagar el servidor de forma ordenada.
     * E: Ninguna.
     * S: Promise que se resuelve al cerrar.
     * R: Desconecta a todos los clientes.
     */
    async detener() {

      monitor.detener();

      for (let i = 0; i < controladorJuego.juegos.length; i++) {

        controladorJuego.juegos[i].inicio.detener();
        controladorJuego.juegos[i].motor.detener();

      }

      await io.close();

    },

  };

}