import { useState } from "react";
import ListaJugadores from "../componentes/ListaJugadores.jsx";
import PaletaColores from "../componentes/PaletaColores.jsx";
import { llamar } from "../servidor.js";
import {
  describirTipo,
  formatearTiempo,
  useCuentaRegresiva,
} from "../utilidades.js";

/**
 * Sala de espera de una partida.
 * Muestra a los jugadores unidos en tiempo real, permite cambiar de color, salir y cuando la
 * partida esté completa, habilita el botón "Entrar al juego". Si la partida no inicia antes de
 * que se agote el tiempo configurado, el servidor la cancela.
 */
export default function Sala({ partida, config, nickname, onSalio }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const restante = useCuentaRegresiva(partida.segundosRestantes, partida);
  const yo = partida.jugadores.find((j) => j.nickname === nickname);
  const ocupados = partida.jugadores
    .filter((j) => j.nickname !== nickname)
    .map((j) => j.color);
  const tematica =
    config.partida.tematicas.find((t) => t.id === partida.tematica)?.nombre ??
    partida.tematica;

  async function ejecutar(evento, datos, alTerminar) {
    setError("");
    setOcupado(true);
    try {
      await llamar(evento, datos);
      alTerminar?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="tarjeta">
      <div className="encabezado">
        <h1>Sala de espera</h1>
        {restante != null && (
          <span className="chip tiempo">
            Expira en {formatearTiempo(restante)}
          </span>
        )}
      </div>

      <div className="codigo-grande">
        <span> 🐍 Código de partida 🐍 </span>
        <strong>{partida.id}</strong>
      </div>
      <p className="datos">
        {tematica} 🐍 {describirTipo(partida)} 🐍 {partida.jugadores.length}/
        {partida.cantidadJugadores} jugadores
      </p>

      <ListaJugadores
        jugadores={partida.jugadores}
        paleta={config.paleta}
        cantidad={partida.cantidadJugadores}
        yo={nickname}
      />

      <label>Tu color</label>
      <PaletaColores
        paleta={config.paleta}
        ocupados={ocupados}
        seleccionado={yo?.color}
        onSeleccionar={(color) => ejecutar("partida:elegirColor", { color })}
      />

      {error && (
        <p className="estado error" role="alert">
          {error}
        </p>
      )}

      <div className="acciones">
        <button
          disabled={ocupado}
          onClick={() => ejecutar("partida:salir", {}, onSalio)}
        >
          Salir de la partida
        </button>
        <button
          className="primario"
          disabled={!partida.completa || ocupado}
          onClick={() => ejecutar("partida:entrar")}
        >
          Entrar al juego
        </button>
      </div>
      {!partida.completa && (
        <p className="sub">
          El botón se habilita cuando se unan todos los jugadores.
        </p>
      )}
    </section>
  );
}
