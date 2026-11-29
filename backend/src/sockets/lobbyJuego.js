import { ErrorDominio } from "../errores.js";
import { EstadoPartida } from "../models/Estados.js";

export const SALA_LOBBY = "lobby";

/**
 * F: Nombre de la sala de Socket.IO.
 * E: Identificador de la partida.
 * S: Nombre de la sala.
 * R: Cada partida tiene su propia sala.
 */
export const salaPartida = (id) => `partida:${id}`;

/**
 * F: Conectar el lobby con Socket.IO.
 * E: io, registry, manager y controladorJuego.
 * S: Ninguna.
 * R: Los jugadores deben tener un nickname registrado.
 */
export function registrarSala(io, { registry, manager, controladorJuego }) {

  const difundirLista = () =>
    io.to(SALA_LOBBY).emit(
      "lobby:partidas",
      manager.listarPendientes()
    );

  // Notificar cambios en las partidas.

  manager.on("cambio", (partida) => {

    difundirLista();

    if (partida.estado !== EstadoPartida.CANCELADA) {

      io.to(salaPartida(partida.id)).emit(
        "partida:actualizada",
        manager.serializar(partida)
      );

    }

  });

  // Notificar la cancelacion de una partida.

  manager.on("cancelada", (partida, motivo) => {

    io.to(salaPartida(partida.id)).emit(
      "partida:cancelada",
      {
        id: partida.id,
        motivo
      }
    );

    io.in(salaPartida(partida.id))
      .socketsLeave(salaPartida(partida.id));

  });

  // Preparar el tablero cuando los jugadores ingresan.

  manager.on("entrando", (partida) => {

    const juego = controladorJuego.prepararJuego(partida);

    io.to(salaPartida(partida.id)).emit(
      "partida:entrando",
      manager.serializar(partida)
    );

    if (juego !== null) {

      io.to(salaPartida(partida.id)).emit(
        "juego:preparacion",
        {
          juego: juego.motor.serializar(),
          jugadoresListos: juego.inicio.jugadoresListos
        }
      );

    }

  });

  io.on("connection", (socket) => {

    /**
     * F: Registrar y manejar los eventos.
     * E: Evento, accion y opciones.
     * S: Ninguna.
     * R: Manejar los errores de las solicitudes.
     */
    const manejar = (
      evento,
      accion,
      { requiereLogin = true } = {}
    ) => {

      socket.on(evento, (payload, ack) => {

        if (typeof payload === "function") {

          ack = payload;
          payload = {};

        }

        const responder =
          typeof ack === "function" ? ack : () => {};

        try {

          const nickname = registry.nicknameDe(socket.id);

          if (requiereLogin && !nickname) {

            throw new ErrorDominio(
              "NO_AUTENTICADO",
              "Debes ingresar un nickname primero."
            );

          }

          const datos = accion(
            payload && typeof payload === "object"
              ? payload
              : {},
            nickname
          );

          responder({
            ok: true,
            ...datos
          });

        } catch (error) {

          if (error instanceof ErrorDominio) {

            responder({
              ok: false,
              error: error.aJSON()
            });

          } else {

            console.error(
              `[gateway] error en "${evento}":`,
              error
            );

            responder({
              ok: false,
              error: {
                codigo: "ERROR_INTERNO",
                mensaje: "Ocurrio un error inesperado."
              }
            });

          }

        }

      });

    };

    // Registrar nickname.

    manejar(
      "auth:login",
      ({ nickname }) => ({
        nickname: registry.registrar(nickname, socket.id)
      }),
      { requiereLogin: false }
    );

    // Suscribirse al lobby.

    manejar("lobby:suscribir", () => {

      socket.join(SALA_LOBBY);

      return {
        partidas: manager.listarPendientes()
      };

    });

    // Salir del lobby.

    manejar("lobby:desuscribir", () => {

      socket.leave(SALA_LOBBY);

      return {};

    });

    // Crear una partida.

    manejar("partida:crear", (datos, nickname) => {

      const partida = manager.crear(nickname, datos);

      socket.join(salaPartida(partida.id));

      return {
        partida: manager.serializar(partida)
      };

    });

    // Unirse a una partida.

    manejar("partida:unirse", ({ id, color }, nickname) => {

      const partida = manager.unirse(
        nickname,
        id,
        color
      );

      socket.join(salaPartida(partida.id));

      return {
        partida: manager.serializar(partida)
      };

    });

    // Elegir el color de la serpiente.

    manejar("partida:elegirColor", ({ color }, nickname) => ({

      partida: manager.serializar(
        manager.elegirColor(nickname, color)
      )

    }));

    // Salir de una partida.

    manejar("partida:salir", (_datos, nickname) => {

      const { partida } = manager.salir(nickname);

      socket.leave(salaPartida(partida.id));

      return {};

    });

    // Ingresar al tablero.

    manejar("partida:entrar", (_datos, nickname) => ({

      partida: manager.serializar(
        manager.entrar(nickname)
      )

    }));

    // Recuperar la partida actual.

    manejar("partida:actual", (_datos, nickname) => {

      const partida = manager.partidaDe(nickname);

      return {
        partida: partida
          ? manager.serializar(partida)
          : null
      };

    });


    // ==========================================
    // EVENTOS DEL JUEGO
    // RF010 - RF015
    // ==========================================


    /**
     * F: Registrar la pulsacion de la tecla U.
     * E: Nickname del jugador conectado.
     * S: Confirmacion del registro.
     * R: La partida debe estar completa.
     */
    manejar("juego:listo", (_datos, nickname) => {

      if (controladorJuego.marcarListo(nickname) === false) {

        throw new ErrorDominio(
          "NO_LISTO",
          "No se pudo registrar al jugador como listo."
        );

      }

      const partida = manager.partidaDe(nickname);

      const juego = controladorJuego.obtenerJuego(
        partida.id
      );

      io.to(salaPartida(partida.id)).emit(
        "juego:listos",
        {
          jugadoresListos: juego.inicio.jugadoresListos,
          total: partida.jugadores.length
        }
      );

      return {};

    });


    /**
     * F: Recuperar el estado actual del juego.
     * E: Nickname del jugador.
     * S: Tablero, serpientes, comida y estado.
     * R: Debe existir un juego preparado.
     */
    manejar("juego:actual", (_datos, nickname) => {

      const partida = manager.partidaDe(nickname);

      let juego = null;

      if (partida) {

        juego = controladorJuego.obtenerJuego(
          partida.id
        );

      }

      if (juego === null) {

        throw new ErrorDominio(
          "NO_JUEGO",
          "No hay un juego preparado."
        );

      }

      return {

        juego: juego.motor.serializar(),
        estado: partida.estado,
        jugadoresListos: juego.inicio.jugadoresListos

      };

    });


    /**
     * F: Cambiar la direccion de una serpiente.
     * E: Direccion y nickname del jugador.
     * S: Confirmacion del movimiento.
     * R: La partida debe estar en ejecucion.
     */
    manejar("juego:direccion", ({ direccion }, nickname) => {

      const partida = manager.partidaDe(nickname);

      if (!partida ||
          partida.estado !== EstadoPartida.EN_EJECUCION) {

        throw new ErrorDominio(
          "NO_EN_EJECUCION",
          "La partida no esta en ejecucion."
        );

      }

      const juego = controladorJuego.obtenerJuego(
        partida.id
      );

      if (juego === null) {

        throw new ErrorDominio(
          "NO_JUEGO",
          "No existe un juego preparado."
        );

      }

      if (juego.motor.cambiarDireccion(
        nickname,
        direccion
      ) === false) {

        throw new ErrorDominio(
          "DIRECCION_INVALIDA",
          "No se pudo cambiar la direccion."
        );

      }

      return {};

    });


    // Desconexion de un jugador.

    socket.on("disconnect", () => {

      const nickname = registry.liberar(socket.id);

      if (nickname) {

        manager.desconectar(nickname);

      }

    });

  });

}