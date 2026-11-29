import { Serpiente } from "../models/Serpiente.js";
import { Tablero } from "../models/Tablero.js";
import { Comida } from "../models/Comida.js";

/**
 * Controla la logica de una partida.
 */
export class MotorJuego {

  /**
   * F: Crear el motor de juego.
   * E: Partida y configuracion.
   * S: Instancia de MotorJuego.
   * R: La partida debe tener jugadores.
   */
  constructor(partida, config) {

    this.partida = partida;
    this.config = config;

    this.tablero = new Tablero(partida.jugadores.length);
    this.serpientes = [];
    this.comidas = [];
    this.intervalo = null;

    this.crearSerpientes();
    this.reponerComidas();
  }

  /**
   * F: Obtener las posiciones ocupadas.
   * E: Ninguna.
   * S: Arreglo de posiciones.
   * R: Ninguna.
   */
  obtenerPosicionesOcupadas() {

    let posiciones = [];

    for (let i = 0; i < this.serpientes.length; i++) {

      let cuerpo = this.serpientes[i].cuerpo;

      for (let j = 0; j < cuerpo.length; j++) {

        posiciones.push(cuerpo[j]);

      }
    }

    return posiciones;
  }

  /**
   * F: Crear una serpiente por jugador.
   * E: Ninguna.
   * S: Ninguna.
   * R: Las posiciones deben estar libres.
   */
  crearSerpientes() {

    for (let i = 0; i < this.partida.jugadores.length; i++) {

      let jugador = this.partida.jugadores[i];

      let ocupadas = this.obtenerPosicionesOcupadas();

      let posicion = this.tablero.obtenerPosicionLibre(ocupadas);

      let serpiente = new Serpiente(jugador, posicion);

      this.serpientes.push(serpiente);
    }
  }

  /**
   * F: Generar comida.
   * E: Ninguna.
   * S: Boolean.
   * R: La posicion debe estar libre.
   */
  generarComida() {

    let ocupadas = this.obtenerPosicionesOcupadas();

    for (let i = 0; i < this.comidas.length; i++) {

      ocupadas.push(this.comidas[i].posicion);

    }

    let posicion = this.tablero.obtenerPosicionLibre(ocupadas);

    if (posicion === null) {

      return false;

    }

    this.comidas.push(new Comida(posicion));

    return true;
  }

  /**
   * F: Mantener un alimento por jugador.
   * E: Ninguna.
   * S: Ninguna.
   * R: Deben existir celdas libres.
   */
  reponerComidas() {

    while (this.comidas.length < this.partida.jugadores.length) {

      if (this.generarComida() === false) {

        return;

      }
    }
  }

  /**
   * F: Buscar y retirar un alimento consumido.
   * E: Posicion de la cabeza.
   * S: Boolean.
   * R: Ninguna.
   */
  consumirComida(posicion) {

    for (let i = 0; i < this.comidas.length; i++) {

      if (this.comidas[i].fueConsumida(posicion)) {

        this.comidas.splice(i, 1);

        return true;

      }
    }

    return false;
  }

  /**
   * F: Buscar una serpiente.
   * E: Nickname.
   * S: Serpiente o null.
   * R: Ninguna.
   */
  obtenerSerpiente(nickname) {

    for (let i = 0; i < this.serpientes.length; i++) {

      if (this.serpientes[i].nickname === nickname) {

        return this.serpientes[i];

      }
    }

    return null;
  }

  /**
   * F: Cambiar la direccion de una serpiente.
   * E: Nickname y direccion.
   * S: Boolean.
   * R: El jugador debe existir.
   */
  cambiarDireccion(nickname, direccion) {

    let serpiente = this.obtenerSerpiente(nickname);

    if (serpiente === null) {

      return false;

    }

    return serpiente.cambiarDireccion(direccion);
  }

  /**
   * F: Detectar una colision.
   * E: Posicion.
   * S: Boolean.
   * R: Ninguna.
   */
  detectarColision(posicion) {

    if (this.tablero.estaDentro(posicion) === false) {

      return true;

    }

    let ocupadas = this.obtenerPosicionesOcupadas();

    if (this.tablero.estaOcupada(posicion, ocupadas)) {

      return true;

    }

    return false;
  }

  /**
   * F: Mover una serpiente una celda.
   * E: Serpiente.
   * S: Ninguna.
   * R: La serpiente debe existir.
   */
  moverSerpiente(serpiente) {

    let posicion = serpiente.siguientePosicion();

    if (posicion === null) {

      return;

    }

    if (this.detectarColision(posicion)) {

      serpiente.reducir(
        this.config.juego.penalizacionColision
      );

      serpiente.detener();

      return;
    }

    if (this.consumirComida(posicion)) {

      serpiente.crecer(posicion);

      this.reponerComidas();

      return;
    }

    serpiente.mover(posicion);
  }

  /**
   * F: Actualizar las serpientes simultaneamente.
   * E: Ninguna.
   * S: Ninguna.
   * R: Ninguna.
   */
  actualizar() {

    let posiciones = [];
    let colisiones = [];

    // Calcular las siguientes posiciones.

    for (let i = 0; i < this.serpientes.length; i++) {

      let posicion = this.serpientes[i].siguientePosicion();

      posiciones.push(posicion);
      colisiones.push(false);
    }

    // Detectar las colisiones normales.

    for (let i = 0; i < posiciones.length; i++) {

      if (posiciones[i] !== null) {

        if (this.detectarColision(posiciones[i])) {

          colisiones[i] = true;

        }
      }
    }

    // Detectar serpientes que van hacia la misma celda.

    for (let i = 0; i < posiciones.length; i++) {

      for (let j = i + 1; j < posiciones.length; j++) {

        if (posiciones[i] !== null && posiciones[j] !== null) {

          if (this.tablero.mismaPosicion(posiciones[i], posiciones[j])) {

            colisiones[i] = true;
            colisiones[j] = true;

          }
        }
      }
    }

    // Ejecutar los movimientos.

    for (let i = 0; i < this.serpientes.length; i++) {

      let serpiente = this.serpientes[i];

      if (posiciones[i] !== null) {

        if (colisiones[i] === true) {

          serpiente.reducir(
            this.config.juego.penalizacionColision
          );

          serpiente.detener();

        } else {

          if (this.consumirComida(posiciones[i])) {

            serpiente.crecer(posiciones[i]);

          } else {

            serpiente.mover(posiciones[i]);

          }
        }
      }
    }

    // Reponer todos los alimentos consumidos.

    this.reponerComidas();
  }

  /**
   * F: Obtener el estado actual del juego.
   * E: Ninguna.
   * S: Objeto con la informacion del juego.
   * R: Ninguna.
   */
  serializar() {

    let serpientes = [];
    let comidas = [];

    for (let i = 0; i < this.serpientes.length; i++) {

      serpientes.push(this.serpientes[i].serializar());

    }

    for (let i = 0; i < this.comidas.length; i++) {

      comidas.push(this.comidas[i].serializar());

    }

    return {

      tablero: this.tablero.serializar(),
      serpientes: serpientes,
      comidas: comidas

    };
  }

  /**
   * F: Iniciar el movimiento automatico y comunicar
   *    las actualizaciones del juego.
   * E: Funcion de actualizacion opcional.
   * S: Ninguna.
   * R: La velocidad debe ser mayor que cero.
   */
  iniciar(alActualizar) {

    if (this.intervalo !== null) {

      return;

    }

    let velocidad = this.config.juego.movimientosPorSegundo;

    if (Number.isFinite(velocidad) === false || velocidad <= 0) {

      return;

    }

    let tiempo = 1000 / velocidad;

    let motor = this;

    this.intervalo = setInterval(function () {

      motor.actualizar();

      if (typeof alActualizar === "function") {

        alActualizar(motor.serializar());

      }

    }, tiempo);
  }

  /**
   * F: Detener el movimiento automatico.
   * E: Ninguna.
   * S: Ninguna.
   * R: Ninguna.
   */
  detener() {

    if (this.intervalo !== null) {

      clearInterval(this.intervalo);

      this.intervalo = null;

    }
  }
}