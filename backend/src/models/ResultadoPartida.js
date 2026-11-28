/**
 * Una entrada del ranking histórico (RF020) / estadística de partida (RF019).
 */
export class ResultadoPartida {
  constructor({
    idPartida, tematica, tipo, variable, ganadores, jugadores, fecha,
  }) {
    this.idPartida = idPartida;
    this.tematica = tematica;
    this.tipo = tipo;            // "TIEMPO" | "LARGO"
    this.variable = variable;    // segundos o largo objetivo
    this.ganadores = ganadores;  // [{ nickname, largo, color }]  (1 o más si empate)
    this.jugadores = jugadores;  // [{ nickname, largo, color }] ordenado desc
    this.fecha = fecha || new Date().toISOString();
  }

  serializar() {
    return {
      idPartida: this.idPartida,
      tematica: this.tematica,
      tipo: this.tipo,
      variable: this.variable,
      ganadores: this.ganadores,
      jugadores: this.jugadores,
      fecha: this.fecha,
    };
  }
}