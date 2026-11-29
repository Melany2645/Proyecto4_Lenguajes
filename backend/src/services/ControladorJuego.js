import { InicioPartida } from "./InicioPartida.js";
import { MotorJuego } from "./MotorJuego.js";
import { EstadoPartida } from "../models/Estados.js";

export class ControladorJuego {

  constructor(config, manager, registroRanking) {

    this.config = config;
    this.manager = manager;
    this.registroRanking = registroRanking;
    this.juegos = [];
    this.io = null;

  }

  /**
   * F: Conectar el controlador con Socket.IO.
   * E: Servidor Socket.IO.
   * S: Ninguna.
   * R: El servidor debe existir.
   */
  conectarSocket(io) {

    this.io = io;

  }

  /**
   * F: Enviar informacion a los jugadores de una partida.
   * E: Identificador, evento y datos.
   * S: Ninguna.
   * R: Socket.IO debe estar conectado.
   */
  enviarEvento(id, evento, datos) {

    if (this.io !== null) {

      this.io.to("partida:" + id).emit(evento, datos);

    }

  }

  /**
   * F: Obtener el juego correspondiente a una partida.
   * E: Identificador de la partida.
   * S: Juego encontrado o null.
   * R: La partida debe tener un juego registrado.
   */
  obtenerJuego(id) {

    for (let i = 0; i < this.juegos.length; i++) {

      if (this.juegos[i].id === id) {

        return this.juegos[i];

      }

    }

    return null;
  }

  /**
   * F: Preparar el tablero y el inicio de una partida.
   * E: Partida.
   * S: Objeto juego o null.
   * R: La partida debe estar completa y en preparacion.
   */
  prepararJuego(partida) {

    if (partida.estado !== EstadoPartida.PREPARACION) {

      return null;

    }

    if (partida.estaCompleta() === false) {

      return null;

    }

    let juego = this.obtenerJuego(partida.id);

    if (juego !== null) {

      return juego;

    }

    juego = {
      id: partida.id,
      partida: partida,
      inicio: new InicioPartida(this.config),
      motor: new MotorJuego(partida, this.config),
      cuentaIniciada: false
    };

    this.juegos.push(juego);

    return juego;
  }

  /**
   * F: Registrar un jugador preparado.
   * E: Nickname del jugador.
   * S: Verdadero o falso.
   * R: El jugador debe pertenecer a una partida
   *    completa y estar conectado.
   */
  marcarListo(nickname) {

    let partida = this.manager.partidaDe(nickname);

    if (!partida) {

      return false;

    }

    if (partida.estado !== EstadoPartida.PREPARACION) {

      return false;

    }

    if (partida.estaCompleta() === false) {

      return false;

    }

    let jugador = partida.obtenerJugador(nickname);

    if (!jugador) {

      return false;

    }

    if (jugador.conectado === false) {

      return false;

    }

    let juego = this.prepararJuego(partida);

    if (juego === null) {

      return false;

    }

    if (juego.cuentaIniciada === true) {

      return false;

    }

    let registrado = juego.inicio.marcarListo(nickname);

    if (registrado === false) {

      return false;

    }

    if (juego.inicio.todosListos(partida.jugadores) === true) {

      this.iniciarJuego(juego);

    }

    return true;
  }

  /**
   * F: Verificar que todos los jugadores esten conectados.
   * E: Partida.
   * S: Verdadero o falso.
   * R: Todos los jugadores deben estar conectados.
   */
  todosConectados(partida) {

    for (let i = 0; i < partida.jugadores.length; i++) {

      if (partida.jugadores[i].conectado === false) {

        return false;

      }

    }

    return true;
  }

  /**
   * F: Cancelar la cuenta regresiva.
   * E: Objeto juego.
   * S: Ninguna.
   * R: El juego debe existir.
   */
  cancelarInicio(juego) {

    juego.inicio.detener();

    juego.inicio.jugadoresListos = [];

    juego.cuentaIniciada = false;

    this.enviarEvento(
      juego.id,
      "juego:inicioCancelado",
      {
        mensaje: "La cuenta regresiva fue cancelada."
      }
    );

    this.enviarEvento(
      juego.id,
      "juego:listos",
      {
        jugadoresListos: [],
        total: juego.partida.jugadores.length
      }
    );

  }

  /**
   * F: Iniciar la cuenta regresiva y el motor del juego.
   * E: Objeto juego.
   * S: Verdadero o falso.
   * R: Todos los jugadores deben estar listos.
   */
  iniciarJuego(juego) {

    if (juego.cuentaIniciada === true) {

      return false;

    }

    if (juego.partida.estado !== EstadoPartida.PREPARACION) {

      return false;

    }

    if (juego.partida.estaCompleta() === false) {

      return false;

    }

    if (juego.inicio.todosListos(juego.partida.jugadores) === false) {

      return false;

    }

    if (this.todosConectados(juego.partida) === false) {

      this.cancelarInicio(juego);

      return false;

    }

    juego.cuentaIniciada = true;

    let controlador = this;

    juego.inicio.iniciar(

      function (segundos) {

        if (juego.partida.estado !== EstadoPartida.PREPARACION ||
            juego.partida.estaCompleta() === false ||
            controlador.todosConectados(juego.partida) === false) {

          controlador.cancelarInicio(juego);

          return;

        }

        controlador.enviarEvento(
          juego.id,
          "juego:cuentaRegresiva",
          {
            segundos: segundos
          }
        );

        console.log("Cuenta regresiva:", segundos);

      },

      function () {

        if (juego.partida.estado !== EstadoPartida.PREPARACION ||
            juego.partida.estaCompleta() === false ||
            controlador.todosConectados(juego.partida) === false ||
            juego.inicio.todosListos(juego.partida.jugadores) === false) {

          controlador.cancelarInicio(juego);

          return;

        }

        juego.partida.transicionar(
          EstadoPartida.EN_EJECUCION
        );

        controlador.enviarEvento(
          juego.id,
          "juego:iniciado",
          {
            estado: juego.partida.estado,
            juego: juego.motor.serializar()
          }
        );

        juego.motor.iniciar(

          function (datos) {

            if (juego.partida.estado !== EstadoPartida.EN_EJECUCION) {

              juego.motor.detener();

              return;

            }

            controlador.enviarEvento(
              juego.id,
              "juego:actualizado",
              {
                juego: datos
              }
            );

          },

          function (datosFinales) {

            if (controlador.registroRanking) {
              try {
                const jugadores = datosFinales.serpientes
                  .map(s => ({
                    nickname: s.nickname,
                    largo: s.largo,
                    color: s.color,
                    posicionFinal: s.posicionFinal || null
                  }))
                  .sort((a, b) => {
                    // Si ambos tienen posicionFinal, ordenar ascendente
                    if (a.posicionFinal && b.posicionFinal) {
                      return a.posicionFinal - b.posicionFinal;
                    }
                    // Si solo uno tiene posicionFinal, va primero
                    if (a.posicionFinal) return -1;
                    if (b.posicionFinal) return 1;
                    // Si ninguno tiene, ordenar por largo descendente
                    return b.largo - a.largo;
                  });

                const ganadores = jugadores.filter(j => j.posicionFinal === 1);

                // Si no hay posicionFinal (ej: fin por tiempo sin muertes), usar largo máximo
                if (ganadores.length === 0) {
                  const maxLargo = jugadores.length > 0 ? jugadores[0].largo : 0;
                  const porLargo = jugadores.filter(j => j.largo === maxLargo);
                  // Asignar posicionFinal basado en largo
                  porLargo.forEach(j => j.posicionFinal = 1);
                  ganadores.push(...porLargo);
                }

                controlador.registroRanking.registrar({
                  idPartida: datosFinales.idPartida,
                  tematica: datosFinales.tematica,
                  tipo: datosFinales.tipo,
                  variable: datosFinales.variable,
                  ganadores: ganadores,
                  jugadores: jugadores
                });

                console.log("Ranking actualizado para partida:", datosFinales.idPartida);
              } catch (error) {
                console.error("Error al registrar en ranking:", error);
              }
            }

            juego.partida.transicionar(EstadoPartida.FINALIZADA);

            controlador.enviarEvento(
              juego.id,
              "juego:finalizado",
              datosFinales
            );

            console.log("Partida finalizada:", juego.id);

          }

        );

        console.log("Partida iniciada:", juego.id);

      }

    );

    return true;
  }

}