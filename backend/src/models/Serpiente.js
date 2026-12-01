/**
 * Representa la serpiente de un jugador dentro del tablero.
 */
export class Serpiente {
  constructor(jugador, posicionInicial) {
    this.nickname = jugador.nickname;
    this.color = jugador.color;

    // Cuerpo: solo coordenadas
    this.cuerpo = [{ x: posicionInicial.x, y: posicionInicial.y }];

    this.historialColores = [this.color];

    this.direccion = null;
    this.direccionPendiente = null;
    this.detenida = true;

    this.comidaConsumida = 0;
    this.venenoConsumido = 0;

    this.inmovilizadaHasta = 0;

    this.viva = true;
    this.posicionFinal = null;
  }

  obtenerCabeza() {
    return this.cuerpo[0];
  }

  obtenerLargo() {
    return this.cuerpo.length;
  }

  cambiarDireccion(direccion) {
    if (this.viva === false) return false;

    const direcciones = {
      ARRIBA: { x: 0, y: -1 },
      ABAJO: { x: 0, y: 1 },
      IZQUIERDA: { x: -1, y: 0 },
      DERECHA: { x: 1, y: 0 },
    };

    if (!Object.hasOwn(direcciones, direccion)) return false;

    const movimiento = direcciones[direccion];
    const direccionActual = this.direccionPendiente || this.direccion;

    // Impide giros de 180 grados incluso cuando se pulsa una tecla
    // durante el intervalo entre dos movimientos del servidor.
    if (
      direccionActual &&
      direccionActual.x === -movimiento.x &&
      direccionActual.y === -movimiento.y
    )
      return false;

    const cabeza = this.obtenerCabeza();

    const siguiente = {
      x: cabeza.x + movimiento.x,
      y: cabeza.y + movimiento.y,
    };

    if (this.cuerpo.length > 1) {
      const cuello = this.cuerpo[1];
      if (siguiente.x === cuello.x && siguiente.y === cuello.y) return false;
    }

    this.direccionPendiente = movimiento;
    this.detenida = false;

    return true;
  }

  siguientePosicion() {
    if (this.viva === false) return null;
    if (this.direccionPendiente !== null) {
      this.direccion = this.direccionPendiente;
      this.direccionPendiente = null;
    }
    if (this.detenida || this.direccion === null) return null;

    const cabeza = this.obtenerCabeza();
    return {
      x: cabeza.x + this.direccion.x,
      y: cabeza.y + this.direccion.y,
    };
  }

  /**
   * F: Desplazar la serpiente una celda.
   * E: Nueva posición de la cabeza.
   * S: Ninguna.
   * R: La posición debe haber sido validada.
   */
  mover(nuevaPosicion) {
    if (this.viva === false) return;
    if (this.detenida) return;

    // Los colores permanecen fijos en el historial
    this.cuerpo.unshift({ x: nuevaPosicion.x, y: nuevaPosicion.y });
    this.cuerpo.pop();
  }

  /**
   * F: Aumentar el largo de la serpiente hacia adelante.
   * E: Nueva posición de la cabeza, color de la fruta, y si es Fruit Mix.
   * S: Ninguna.
   * R: Debe existir alimento en la posición validada.
   */
  crecer(nuevaPosicion, colorFruta, esFruitMix) {
    if (this.viva === false) return;

    // Agregar nueva cabeza al cuerpo
    this.cuerpo.unshift({ x: nuevaPosicion.x, y: nuevaPosicion.y });

    const colorSegmento = esFruitMix ? colorFruta || this.color : this.color;
    this.historialColores.push(colorSegmento);

    this.comidaConsumida++;
  }

  reducir(cantidad) {
    for (let i = 0; i < cantidad && this.cuerpo.length > 0; i++) {
      this.cuerpo.pop();
      this.historialColores.pop();
    }

    if (this.cuerpo.length === 0) {
      this.morir();
    }
  }

  detener() {
    this.detenida = true;
    this.direccion = null;
    this.direccionPendiente = null;
  }

  morir() {
    this.viva = false;
    this.detenida = true;
    this.direccion = null;
    this.direccionPendiente = null;
    this.cuerpo = [];
    this.historialColores = [];
  }

  estaInmovilizada(ahora = Date.now()) {
    return ahora < this.inmovilizadaHasta;
  }

  aplicarEfectoVeneno(ahora = Date.now(), duracionMs = 3000) {
    if (this.cuerpo.length > 0) {
      this.cuerpo.pop();
      this.historialColores.pop();
    }

    this.venenoConsumido++;

    if (this.cuerpo.length === 0) {
      this.morir();
    } else {
      this.inmovilizadaHasta = ahora + duracionMs;
    }
  }

  serializar() {
    const coloresActuales = this.historialColores
      .slice(-this.cuerpo.length)
      .reverse();

    return {
      nickname: this.nickname,
      color: this.color,
      colores: coloresActuales,
      cuerpo: this.cuerpo.map((c) => ({ x: c.x, y: c.y })),
      direccion: this.direccion ? { ...this.direccion } : null,
      detenida: this.detenida,
      largo: this.obtenerLargo(),
      comidaConsumida: this.comidaConsumida,
      venenoConsumido: this.venenoConsumido,
      inmovilizadaHasta: this.inmovilizadaHasta,
      viva: this.viva,
      posicionFinal: this.posicionFinal,
    };
  }
}
