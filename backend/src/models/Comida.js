/**
 * Representa la comida dentro del tablero.
 */
export class Comida {

  /**
   * F: Crear una comida.
   * E: Posicion inicial y color (opcional, por defecto 'rojo').
   * S: Instancia de Comida.
   * R: La posicion debe estar libre.
   */
  constructor(posicion, color) {
    this.posicion = posicion;
    this.color = color || "rojo";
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
   * S: Objeto con coordenadas y color.
   * R: Ninguna.
   */
  serializar() {
    return {
      x: this.posicion.x,
      y: this.posicion.y,
      color: this.color 
    };
  }
}