/**
 * Representa la comida dentro del tablero.
 */
export class Comida {

  /**
   * F: Crear una comida.
   * E: Posicion inicial.
   * S: Instancia de Comida.
   * R: La posicion debe estar libre.
   */
  constructor(posicion) {
    this.posicion = posicion;
  }

  /**
   * F: Verificar si la serpiente alcanza la comida.
   * E: Posicion de la cabeza.
   * S: Boolean.
   * R: Ninguna.
   */
  fueConsumida(cabeza) {
    if (cabeza.x === this.posicion.x &&
        cabeza.y === this.posicion.y) {
      return true;
    }

    return false;
  }

  /**
   * F: Cambiar la ubicacion de la comida.
   * E: Nueva posicion.
   * S: Ninguna.
   * R: La nueva posicion debe estar libre.
   */
  cambiarPosicion(posicion) {
    this.posicion = posicion;
  }

  /**
   * F: Obtener los datos publicos de la comida.
   * E: Ninguna.
   * S: Objeto con coordenadas.
   * R: Ninguna.
   */
  serializar() {
    return {
      x: this.posicion.x,
      y: this.posicion.y
    };
  }
}