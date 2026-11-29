/**
 * Gestiona el veneno del tablero: aparición periódica, cambio de ubicación,
 */
export class VenenoManager {
  /**
   * F: Preparar el gestor con la config de juego.veneno y el tamaño del tablero.
   * E: config (con juego.veneno y partida.jugadoresMaximo), filas, columnas.
   * S: Instancia sin venenos.
   * R: -
   */
  constructor({ config, filas, columnas, reloj = () => Date.now() }) {
    const v = config.juego.veneno;
    this.maximo = v.maximo;
    this.intervaloAparicionMs = v.intervaloAparicionSegundos * 1000;
    this.intervaloCambioMs = v.intervaloCambioUbicacionSegundos * 1000;
    this.inmovilizacionMs = v.inmovilizacionSegundos * 1000;
    this.decrecimiento = 1; // el PDF fija "decrece 1 unidad"
    this.filas = filas;
    this.columnas = columnas;
    this.reloj = reloj;
    this.venenos = []; // [{ id, x, y, creadoEn, ultimaMovido }]
    this.siguienteId = 1;
    this.ultimoSpawn = 0;
  }

  /**
   * F: Devolver las celdas libres (no ocupadas por serpientes ni comida).
   * E: ocupadas = Set de claves "x,y".
   * S: Arreglo de {x, y}.
   * R: -
   */
  #celdasLibres(ocupadas) {
    const libres = [];
    for (let y = 0; y < this.filas; y += 1) {
      for (let x = 0; x < this.columnas; x += 1) {
        if (!ocupadas.has(`${x},${y}`)) libres.push({ x, y });
      }
    }
    return libres;
  }

  /**
   * F: Liberar un veneno si corresponde (por intervalo y por máximo).
   * E: ocupadas (Set "x,y").
   * S: Arreglo de venenos recién creados.
   * R: No spawnea si ya hay `maximo` en tablero.
   */
  spawn(ocupadas) {
    const ahora = this.reloj();
    if (ahora - this.ultimoSpawn < this.intervaloAparicionMs) return [];
    this.ultimoSpawn = ahora;
    if (this.venenos.length >= this.maximo) return [];

    const libres = this.#celdasLibres(ocupadas);
    if (libres.length === 0) return [];
    const pos = libres[Math.floor(Math.random() * libres.length)];
    const veneno = {
      id: this.siguienteId++,
      x: pos.x,
      y: pos.y,
      creadoEn: ahora,
      ultimaMovido: ahora,
    };
    this.venenos.push(veneno);
    return [veneno];
  }

  /**
   * F: Cambiar de ubicación los venenos que cumplan su intervalo.
   * E: ocupadas (Set "x,y").
   * S: Arreglo de venenos movidos.
   * R: Un veneno que ya estaba en la posición nueva no cuenta como movido.
   */
  relocate(ocupadas) {
    const ahora = this.reloj();
    const movidos = [];
    for (const v of this.venenos) {
      if (ahora - v.ultimaMovido < this.intervaloCambioMs) continue;
      const libres = this.#celdasLibres(ocupadas).filter(
        (c) => !(c.x === v.x && c.y === v.y),
      );
      if (libres.length === 0) continue;
      const pos = libres[Math.floor(Math.random() * libres.length)];
      v.x = pos.x;
      v.y = pos.y;
      v.ultimaMovido = ahora;
      movidos.push(v);
    }
    return movidos;
  }

  /**
   * F: Consumir el veneno en una posición (cuando una serpiente lo come).
   * E: x, y.
   * S: El veneno consumido o null.
   * R: Lo elimina del tablero.
   */
  consume(x, y) {
    const idx = this.venenos.findIndex((v) => v.x === x && v.y === y);
    if (idx === -1) return null;
    const [veneno] = this.venenos.splice(idx, 1);
    return veneno;
  }

  /**
   * F: Aplicar el efecto del veneno a una serpiente (decrecer + inmovilizar).
   * E: serpiente (con cuerpo[] y campo inmovilizadaHasta).
   * S: Ninguna (muta la serpiente).
   * R: El cuerpo nunca baja de 1 segmento (largo mínimo).
   */
  aplicarEfecto(serpiente) {
    const ahora = this.reloj();
    // decrecer `decrecimiento` desde la cola
    for (let i = 0; i < this.decrecimiento; i += 1) {
      if (serpiente.cuerpo.length > 1) serpiente.cuerpo.pop();
    }
    // inmovilizar
    serpiente.inmovilizadaHasta = ahora + this.inmovilizacionMs;
  }

  /**
   * F: Serializar los venenos para enviarlos por socket.
   * E: Ninguna.
   * S: Arreglo [{id, x, y}].
   * R: -
   */
  serializar() {
    return this.venenos.map(({ id, x, y }) => ({ id, x, y }));
  }

  /**
   * F: Ver si una serpiente está inmovilizada ahora.
   * E: serpiente.
   * S: boolean.
   * R: -
   */
  estaInmovil(serpiente) {
    return (
      serpiente.inmovilizadaHasta && this.reloj() < serpiente.inmovilizadaHasta
    );
  }

  /** F: Reiniciar (nueva partida). */
  reiniciar() {
    this.venenos = [];
    this.siguienteId = 1;
    this.ultimoSpawn = 0;
  }
}