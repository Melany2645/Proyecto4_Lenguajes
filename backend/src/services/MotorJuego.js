import { Serpiente } from "../models/Serpiente.js";
import { Tablero } from "../models/Tablero.js";
import { Comida } from "../models/Comida.js";
import { VenenoManager } from "./VenenoManager.js";

/**
 * Controla la lógica de una partida.
 */
export class MotorJuego {

  static COLORES_FRUTAS = ["rojo", "amarillo", "morado", "verde", "naranja"];

  constructor(partida, config) {

    this.partida = partida;
    this.config = config;

    this.tablero = new Tablero(partida.jugadores.length);
    this.serpientes = [];
    this.comidas = [];
    this.intervalo = null;
    this.finalizado = false;

    this.ordenMuerte = 0;
    this.totalJugadores = partida.jugadores.length;

    this.venenoManager = new VenenoManager({
      config,
      filas: this.tablero.alto,
      columnas: this.tablero.ancho,
    });

    let tipoRaw = (partida.tipo || "").toString().toUpperCase();
    if (tipoRaw === "TIME") tipoRaw = "TIEMPO";
    if (tipoRaw === "LENGTH") tipoRaw = "LARGO";

    this.tipoPartida = tipoRaw;
    this.variablePartida = Number(partida.variable ?? partida.largoObjetivo ?? partida.duracion) || 0;
    this.idPartida = partida.id;
    this.tematicaPartida = partida.tematica;
    this.tiempoRestante = 0;
    this.alFinalizar = null;

    const tematicaNormalizada = (this.tematicaPartida || "")
      .toString()
      .toLowerCase()
      .replace(/[\s_-]/g, "");

    this.esFruitMix = tematicaNormalizada === "fruitmix";

    console.log(
      `Partida ${this.idPartida} | tematica recibida: "${this.tematicaPartida}" | esFruitMix: ${this.esFruitMix}`
    );

    if (this.tipoPartida === "TIEMPO") {
      this.tiempoRestante = this.variablePartida;
    }

    this.crearSerpientes();
    this.reponerComidas();
  }

  obtenerColorFrutaAleatorio() {
    const colores = MotorJuego.COLORES_FRUTAS;
    return colores[Math.floor(Math.random() * colores.length)];
  }

  obtenerPosicionesOcupadas() {

    let posiciones = [];

    for (let i = 0; i < this.serpientes.length; i++) {

      if (this.serpientes[i].viva === false) continue;

      let cuerpo = this.serpientes[i].cuerpo;

      for (let j = 0; j < cuerpo.length; j++) {

        posiciones.push(cuerpo[j]);

      }
    }

    return posiciones;
  }

  obtenerPosicionesOcupadasConTodo() {

    let ocupadas = this.obtenerPosicionesOcupadas();

    for (let i = 0; i < this.comidas.length; i++) {

      ocupadas.push(this.comidas[i].posicion);

    }

    const venenos = this.venenoManager.venenos;
    for (let i = 0; i < venenos.length; i++) {

      ocupadas.push({ x: venenos[i].x, y: venenos[i].y });

    }

    return ocupadas;
  }

  crearSerpientes() {

    for (let i = 0; i < this.partida.jugadores.length; i++) {

      let jugador = this.partida.jugadores[i];

      let ocupadas = this.obtenerPosicionesOcupadas();

      let posicion = this.tablero.obtenerPosicionLibre(ocupadas);

      let serpiente = new Serpiente(jugador, posicion);

      this.serpientes.push(serpiente);

    }
  }

  generarComida() {

    let ocupadas = this.obtenerPosicionesOcupadasConTodo();

    let posicion = this.tablero.obtenerPosicionLibre(ocupadas);

    if (posicion === null) {

      return false;

    }

    const color = this.esFruitMix ? this.obtenerColorFrutaAleatorio() : "rojo";

    this.comidas.push(new Comida(posicion, color));

    return true;

  }

  reponerComidas() {

    let vivas = this.serpientes.filter(s => s.viva).length;

    while (this.comidas.length < vivas) {

      if (this.generarComida() === false) {

        return;

      }
    }
  }

  consumirComida(posicion) {

    for (let i = 0; i < this.comidas.length; i++) {

      if (this.comidas[i].fueConsumida(posicion)) {

        const color = this.comidas[i].color;
        this.comidas.splice(i, 1);
        return color;

      }
    }

    return null;

  }

  consumirVeneno(posicion) {

    const veneno = this.venenoManager.consume(posicion.x, posicion.y);

    if (veneno !== null) {

      return true;

    }

    return false;

  }

  obtenerSerpiente(nickname) {

    for (let i = 0; i < this.serpientes.length; i++) {

      if (this.serpientes[i].nickname === nickname) {

        return this.serpientes[i];

      }
    }

    return null;

  }

  cambiarDireccion(nickname, direccion) {

    let serpiente = this.obtenerSerpiente(nickname);

    if (serpiente === null) {

      return false;

    }

    return serpiente.cambiarDireccion(direccion);

  }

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

  moverSerpiente(serpiente) {

    let posicion = serpiente.siguientePosicion();

    if (posicion === null) {

      return;

    }

    if (this.detectarColision(posicion)) {

      serpiente.reducir(this.config.juego.penalizacionColision);

      serpiente.detener();

      return;
    }

    const colorComida = this.consumirComida(posicion);

    if (colorComida !== null) {

      serpiente.crecer(posicion, colorComida, this.esFruitMix);

      this.reponerComidas();

      return;
    }

    serpiente.mover(posicion);

  }

  procesarMuertes() {

    for (let i = 0; i < this.serpientes.length; i++) {

      let s = this.serpientes[i];

      if (s.viva === false && s.posicionFinal === null) {

        this.ordenMuerte++;

        s.posicionFinal = this.totalJugadores - this.ordenMuerte + 1;

        console.log(`Serpiente ${s.nickname} murió. Posición: ${s.posicionFinal}`);

      }
    }

    let vivas = this.serpientes.filter(s => s.viva).length;

    if (vivas <= 1) {

      for (let i = 0; i < this.serpientes.length; i++) {

        let s = this.serpientes[i];

        if (s.viva === true && s.posicionFinal === null) {

          s.posicionFinal = 1;

        }
      }

      this.terminar();

    }
  }

  actualizar() {

    if (this.tipoPartida === "TIEMPO") {
      this.tiempoRestante -= (1 / this.config.juego.movimientosPorSegundo);
    }

    let posiciones = [];
    let colisiones = [];

    for (let i = 0; i < this.serpientes.length; i++) {

      if (this.serpientes[i].viva === false) {

        posiciones.push(null);
        colisiones.push(false);
        continue;

      }

      if (this.venenoManager.estaInmovil(this.serpientes[i])) {

        posiciones.push(null);

      } else {

        let posicion = this.serpientes[i].siguientePosicion();

        posiciones.push(posicion);

      }

      colisiones.push(false);
    }

    for (let i = 0; i < posiciones.length; i++) {

      if (posiciones[i] !== null) {

        if (this.detectarColision(posiciones[i])) {

          colisiones[i] = true;

        }
      }
    }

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

    for (let i = 0; i < this.serpientes.length; i++) {

      let serpiente = this.serpientes[i];

      if (serpiente.viva === false) continue;

      if (posiciones[i] !== null) {

        if (colisiones[i] === true) {

          serpiente.reducir(this.config.juego.penalizacionColision);

          serpiente.detener();

        } else {

          if (this.consumirVeneno(posiciones[i])) {

            serpiente.aplicarEfectoVeneno(
              Date.now(),
              this.config.juego.veneno.inmovilizacionSegundos * 1000
            );

            serpiente.mover(posiciones[i]);

          } else {

            const colorComida = this.consumirComida(posiciones[i]);

            if (colorComida !== null) {

              serpiente.crecer(posiciones[i], colorComida, this.esFruitMix);

              this.reponerComidas();

            } else {

              serpiente.mover(posiciones[i]);

            }

          }
        }
      }
    }

    this.reponerComidas();

    const ocupadasParaVeneno = new Set();
    for (const p of this.obtenerPosicionesOcupadasConTodo()) {
      ocupadasParaVeneno.add(`${p.x},${p.y}`);
    }
    this.venenoManager.spawn(ocupadasParaVeneno);
    this.venenoManager.relocate(ocupadasParaVeneno);

    this.procesarMuertes();

    if (this.finalizado) return;

    if (this.tipoPartida === "TIEMPO" && this.tiempoRestante <= 0) {
      this.tiempoRestante = 0;
      this.terminar();
      return;
    }

    if (this.tipoPartida === "LARGO") {
      for (let i = 0; i < this.serpientes.length; i++) {
        if (this.serpientes[i].obtenerLargo() >= this.variablePartida) {
          this.terminar();
          return;
        }
      }
    }
  }

  terminar() {
    if (this.finalizado) return;
    this.finalizado = true;
    this.detener();
    if (this.alFinalizar) {
      this.alFinalizar(this.serializarConInfo());
    }
  }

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
      comidas: comidas,
      venenos: this.venenoManager.serializar(),
      tiempo: Math.max(0, Math.ceil(this.tiempoRestante)),

    };

  }

  serializarConInfo() {
    return {
      serpientes: this.serpientes.map(s => s.serializar()),
      tipo: this.tipoPartida,
      variable: this.variablePartida,
      tematica: this.tematicaPartida,
      idPartida: this.idPartida,
    };
  }

  iniciar(alActualizar, alFinalizar) {

    if (this.intervalo !== null) {

      return;

    }

    this.alFinalizar = alFinalizar;

    let velocidad = this.config.juego.movimientosPorSegundo;

    if (Number.isFinite(velocidad) === false || velocidad <= 0) {

      return;

    }

    let tiempo = 1000 / velocidad;

    let motor = this;

    this.intervalo = setInterval(function () {

      motor.actualizar();

      if (!motor.finalizado && typeof alActualizar === "function") {

        alActualizar(motor.serializar());

      }

    }, tiempo);
  }

  detener() {

    if (this.intervalo !== null) {

      clearInterval(this.intervalo);

      this.intervalo = null;

    }
  }
}