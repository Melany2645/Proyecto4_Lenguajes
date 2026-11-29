import { useState } from "react";
import PaletaColores from "../componentes/PaletaColores.jsx";
import { llamar } from "../servidor.js";

/**
 * Creación de partidas.
 * El usuario elige el tipo de forma de juego, largo o tiempo, la temática, la cantidad de
 * jugadores y el color de su serpiente, el servidor valida todo y devuelve el código de partida.
 *
 */
export default function CrearPartida({ config, onCreada, onVolver }) {
  const { tipos, tematicas, jugadoresMinimo, jugadoresMaximo } = config.partida;
  const [tipo, setTipo] = useState("TIEMPO");
  const [variable, setVariable] = useState(120);
  const [tematica, setTematica] = useState(tematicas[0].id);
  const [cantidad, setCantidad] = useState(jugadoresMinimo);
  const [color, setColor] = useState(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const reglas = tipos[tipo];

  /**
   * F: Cambiar el tipo de partida y ajustar la variable.
   * E: nuevoTipo.
   * S: Ninguna.
   * R:
   */
  function cambiarTipo(nuevoTipo) {
    setTipo(nuevoTipo);
    const sugerido = nuevoTipo === "TIEMPO" ? 120 : 20;
    const { minimo, maximo } = tipos[nuevoTipo];
    setVariable(Math.min(maximo, Math.max(minimo, sugerido)));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setError("");
    if (!color) {
      setError("Elige el color de tu serpiente.");
      return;
    }
    setEnviando(true);
    try {
      const r = await llamar("partida:crear", {
        tipo,
        variable: Number(variable),
        tematica,
        cantidadJugadores: Number(cantidad),
        color,
      });
      onCreada(r.partida);
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta">
      <h1>Crear partida</h1>
      <form onSubmit={enviar}>
        <fieldset>
          <legend>Tipo de juego</legend>
          <label className="radio">
            <input
              type="radio"
              checked={tipo === "TIEMPO"}
              onChange={() => cambiarTipo("TIEMPO")}
            />
            <span>
              <strong>Tiempo</strong> — Se juega hasta que se agote el tiempo.
            </span>
          </label>
          <label className="radio">
            <input
              type="radio"
              checked={tipo === "LARGO"}
              onChange={() => cambiarTipo("LARGO")}
            />
            <span>
              <strong>Largo</strong> — Gana primero alcance el largo indicado.
            </span>
          </label>
        </fieldset>

        <label htmlFor="variable">
          {tipo === "TIEMPO" ? "Duración" : "Largo a alcanzar"} ({reglas.unidad}
          , de {reglas.minimo} a {reglas.maximo})
        </label>
        <input
          id="variable"
          type="number"
          min={reglas.minimo}
          max={reglas.maximo}
          step="1"
          value={variable}
          onChange={(e) => setVariable(e.target.value)}
          required
        />

        <label htmlFor="tematica">Temática</label>
        <select
          id="tematica"
          value={tematica}
          onChange={(e) => setTematica(e.target.value)}
        >
          {tematicas.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>

        <label htmlFor="cantidad">
          Cantidad de jugadores ({jugadoresMinimo} a {jugadoresMaximo})
        </label>
        <input
          id="cantidad"
          type="number"
          min={jugadoresMinimo}
          max={jugadoresMaximo}
          step="1"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          required
        />

        <label>Color de tu serpiente</label>
        <PaletaColores
          paleta={config.paleta}
          seleccionado={color}
          onSeleccionar={setColor}
        />

        {error && (
          <p className="estado error" role="alert">
            {error}
          </p>
        )}
        <div className="acciones">
          <button type="button" onClick={onVolver}>
            Volver
          </button>
          <button type="submit" className="primario" disabled={enviando}>
            {enviando ? "Creando…" : "Crear partida"}
          </button>
        </div>
      </form>
    </section>
  );
}
