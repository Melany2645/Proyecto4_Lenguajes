import { colorHex } from "../utilidades.js";

/**
 * Lista de jugadores de una partida, cada uno con el color de su serpiente.
 *
 */
export default function ListaJugadores({ jugadores, paleta, cantidad, yo }) {
  const libres = Math.max(0, cantidad - jugadores.length);
  return (
    <ul className="jugadores">
      {jugadores.map((j) => (
        <li key={j.nickname} className={j.nickname === yo ? "yo" : ""}>
          <span
            className="punto"
            style={{ background: colorHex(paleta, j.color) }}
          />
          {j.nickname}
          {j.nickname === yo && <small> (tú)</small>}
        </li>
      ))}
      {Array.from({ length: libres }, (_, i) => (
        <li key={`libre-${i}`} className="libre">
          <span className="punto vacio" />
          Esperando jugador…
        </li>
      ))}
    </ul>
  );
}
