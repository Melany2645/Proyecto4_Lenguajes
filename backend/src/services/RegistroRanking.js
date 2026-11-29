import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ResultadoPartida } from "../models/ResultadoPartida.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUTA = path.resolve(__dirname, "../../data/ranking.json");

/**
 * Guarda el histórico de partidas terminadas (RF020) y sirve las
 * estadísticas por juego (RF019). Persiste en JSON para no depender de BD.
 */
export class RegistroRanking {
  constructor() {
    this.resultados = [];
    this.#cargar();
  }

  #cargar() {
    try {
      if (fs.existsSync(RUTA)) {
        const datos = JSON.parse(fs.readFileSync(RUTA, "utf-8"));
        this.resultados = datos.map((d) => new ResultadoPartida(d));
      }
    } catch {
      this.resultados = [];
    }
  }

  #guardar() {
    fs.mkdirSync(path.dirname(RUTA), { recursive: true });
    fs.writeFileSync(RUTA, JSON.stringify(this.resultados, null, 2), "utf-8");
  }

  /**
   * F: Registrar una partida finalizada.
   * E: datos (ver ResultadoPartida).
   * S: El resultado guardado.
   * R: Lanza Error si falta idPartida o ganadores.
   */
  registrar(datos) {
    if (!datos.idPartida || !Array.isArray(datos.ganadores)) {
      throw new Error("Ranking: se requiere idPartida y ganadores[].");
    }
    const r = new ResultadoPartida(datos);
    this.resultados.unshift(r); // el más reciente primero
    this.#guardar();
    return r;
  }

  /** F: Listar todo el histórico (RF020). */
  listar() {
    return this.resultados.map((r) => r.serializar());
  }

  /** F: Obtener la estadística de una partida por id (RF019). */
  porId(id) {
    const r = this.resultados.find((x) => x.idPartida === id);
    return r ? r.serializar() : null;
  }
}