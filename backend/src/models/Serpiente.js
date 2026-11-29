/**
 * Representa la serpiente de un jugador dentro del tablero.
 */
export class Serpiente {
  /**
   * F: Crear una serpiente de largo inicial 1.
   * E: Jugador y posición inicial.
   * S: Instancia de Serpiente.
   * R: La posición inicial debe estar disponible.
   */
  constructor(jugador, posicionInicial) {
    this.nickname = jugador.nickname;
    this.color = jugador.color;

    this.cuerpo = [{ ...posicionInicial }];

    this.direccion = null;
    this.detenida = true;

    this.comidaConsumida = 0;
    this.venenoConsumido = 0;

    this.inmovilizadaHasta = 0;
  }

  /**
   * F: Obtener la cabeza de la serpiente.
   * E: Ninguna.
   * S: Coordenadas de la cabeza.
   * R: La serpiente debe tener al menos una celda.
   */
  obtenerCabeza() {
    return this.cuerpo[0];
  }

  /**
   * F: Obtener el largo actual de la serpiente.
   * E: Ninguna.
   * S: Cantidad de segmentos.
   * R: Ninguna.
   */
  obtenerLargo() {
    return this.cuerpo.length;
  }

  /**
   * F: Cambiar la dirección de movimiento.
   * E: Dirección solicitada.
   * S: Boolean que indica si se aceptó el cambio.
   * R: No permite invertir la dirección hacia el cuello.
   */
  cambiarDireccion(direccion) {
    const direcciones = {
      ARRIBA: { x: 0, y: -1 },
      ABAJO: { x: 0, y: 1 },
      IZQUIERDA: { x: -1, y: 0 },
      DERECHA: { x: 1, y: 0 }
    };

    if (!Object.hasOwn(direcciones, direccion)) {
      return false;
    }

    const movimiento = direcciones[direccion];
    const cabeza = this.obtenerCabeza();

    const siguiente = {
      x: cabeza.x + movimiento.x,
      y: cabeza.y + movimiento.y
    };

    // Evitar que la cabeza avance hacia el cuello.
    if (this.cuerpo.length > 1) {
      const cuello = this.cuerpo[1];

      if (
        siguiente.x === cuello.x &&
        siguiente.y === cuello.y
      ) {
        return false;
      }
    }

    this.direccion = movimiento;
    this.detenida = false;

    return true;
  }

  /**
   * F: Calcular la siguiente posición de la cabeza.
   * E: Ninguna.
   * S: Coordenadas de la siguiente posición o null.
   * R: La serpiente debe estar en movimiento.
   */
  siguientePosicion() {
    if (this.detenida || this.direccion === null) {
      return null;
    }

    const cabeza = this.obtenerCabeza();

    return {
      x: cabeza.x + this.direccion.x,
      y: cabeza.y + this.direccion.y
    };
  }

  /**
   * F: Desplazar la serpiente una celda.
   * E: Nueva posición de la cabeza.
   * S: Ninguna.
   * R: La posición debe haber sido validada.
   */
  mover(nuevaPosicion) {
    if (this.detenida) return;

    this.cuerpo.unshift({ ...nuevaPosicion });
    this.cuerpo.pop();
  }

  /**
   * F: Aumentar el largo de la serpiente hacia adelante.
   * E: Nueva posición de la cabeza.
   * S: Ninguna.
   * R: Debe existir alimento en la posición validada.
   */
  crecer(nuevaPosicion) {
    this.cuerpo.unshift({ ...nuevaPosicion });
    this.comidaConsumida++;
  }

  /**
   * F: Reducir el largo de la serpiente desde la cola.
   * E: Cantidad de segmentos a eliminar.
   * S: Ninguna.
   * R: Debe conservar al menos una celda.
   */
  reducir(cantidad) {
    for (
      let i = 0;
      i < cantidad && this.cuerpo.length > 1;
      i++
    ) {
      this.cuerpo.pop();
    }
  }

  /**
   * F: Detener el movimiento de la serpiente.
   * E: Ninguna.
   * S: Ninguna.
   * R: Requiere una nueva dirección para continuar.
   */
  detener() {
    this.detenida = true;
    this.direccion = null;
  }

  /**
   * F: Verificar si la serpiente está inmovilizada en este momento.
   * E: Timestamp actual (opcional).
   * S: Boolean.
   * R: Ninguna.
   */
  estaInmovilizada(ahora = Date.now()) {
    return ahora < this.inmovilizadaHasta;
  }

  /**
   * F: Aplicar el efecto del veneno: decrecer 1 celda e inmovilizar.
   * E: Timestamp actual y duración de la inmovilidad en ms.
   * S: Ninguna.
   * R: El cuerpo nunca baja de 1 segmento.
   */
  aplicarEfectoVeneno(ahora = Date.now(), duracionMs = 3000) {
    // Decrecer 1 unidad desde la cola
    if (this.cuerpo.length > 1) {
      this.cuerpo.pop();
    }
    // Inmovilizar
    this.inmovilizadaHasta = ahora + duracionMs;
    this.venenoConsumido++;
  }

  /**
   * F: Obtener la representación pública de la serpiente.
   * E: Ninguna.
   * S: Objeto con los datos de la serpiente.
   * R: Ninguna.
   */
  serializar() {
    return {
      nickname: this.nickname,
      color: this.color,
      cuerpo: this.cuerpo.map((celda) => ({ ...celda })),
      direccion: this.direccion
        ? { ...this.direccion }
        : null,
      detenida: this.detenida,
      largo: this.obtenerLargo(),
      comidaConsumida: this.comidaConsumida,
      venenoConsumido: this.venenoConsumido,
      inmovilizadaHasta: this.inmovilizadaHasta
    };
  }
}