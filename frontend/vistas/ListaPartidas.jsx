import { useEffect, useState } from "react";
import ListaJugadores from "../componentes/ListaJugadores.jsx";
import PaletaColores from "../componentes/PaletaColores.jsx";
import { llamar, socket } from "../servidor.js";
import {
  describirTipo,
  formatearTiempo,
  useCuentaRegresiva,
} from "../utilidades.js";

/**
 * Tarjeta de una partida pendiente: datos, jugadores unidos, tiempo de espera y, al pulsar
 * Unirse, la paleta para elegir color antes de confirmar.
 */
function TarjetaPartida({
  partida,
  config,
  nickname,
  abierta,
  onAbrir,
  onUnirse,
  enviando,
}) {
  const [color, setColor] = useState(null);
  const restante = useCuentaRegresiva(partida.segundosRestantes, partida);
  const tematica =
    config.partida.tematicas.find((t) => t.id === partida.tematica)?.nombre ??
    partida.tematica;
  const ocupados = partida.jugadores.map((j) => j.color);
  const miPartida = partida.jugadores.some((j) => j.nickname === nickname);

  return (
    <article className="partida">
      <header>
        <span className="codigo" title="Código de partida">
          {partida.id}
        </span>
        <span className="chip">{tematica}</span>
        <span className="chip">{describirTipo(partida)}</span>
        <span className="chip">
          {partida.jugadores.length}/{partida.cantidadJugadores} jugadores
        </span>
        {restante != null && (
          <span className="chip tiempo">
            Expira en {formatearTiempo(restante)}
          </span>
        )}
      </header>
      <ListaJugadores
        jugadores={partida.jugadores}
        paleta={config.paleta}
        cantidad={partida.cantidadJugadores}
        yo={nickname}
      />
      {abierta ? (
        <div className="elegir-color">
          <label>Elige el color de tu serpiente</label>
          <PaletaColores
            paleta={config.paleta}
            ocupados={ocupados}
            seleccionado={color}
            onSeleccionar={setColor}
          />
          <div className="acciones">
            <button onClick={() => onAbrir(null)}>Cancelar</button>
            <button
              className="primario"
              disabled={!color || enviando}
              onClick={() => onUnirse(partida.id, color)}
            >
              {enviando ? "Uniéndose…" : "Confirmar y unirme"}
            </button>
          </div>
        </div>
      ) : (
        <button
          className="primario"
          disabled={miPartida || partida.completa}
          onClick={() => onAbrir(partida.id)}
        >
          {partida.completa ? "Completa" : "Unirse"}
        </button>
      )}
    </article>
  );
}

/**
 * Visualización de partidas disponibles y unión a una partida.
 * La lista se mantiene al día con los eventos lobby:partidas del servidor.
 */
export default function ListaPartidas({ config, nickname, onUnido, onVolver }) {
  const [partidas, setPartidas] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const alRecibir = (lista) => setPartidas(lista);
    socket.on("lobby:partidas", alRecibir);
    llamar("lobby:suscribir")
      .then((r) => setPartidas(r.partidas))
      .catch((e) => setError(e.message));
    return () => {
      socket.off("lobby:partidas", alRecibir);
      llamar("lobby:desuscribir").catch(() => {});
    };
  }, []);

  async function unirse(id, color) {
    setError("");
    setEnviando(true);
    try {
      const r = await llamar("partida:unirse", { id, color });
      onUnido(r.partida);
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section>
      <div className="encabezado">
        <h1>Partidas por iniciar</h1>
        <button onClick={onVolver}>Volver</button>
      </div>
      {error && (
        <p className="estado error" role="alert">
          {error}
        </p>
      )}
      {partidas === null && <p className="sub">Cargando partidas…</p>}
      {partidas?.length === 0 && (
        <p className="vacio-lista">
          No hay partidas esperando jugadores. ¡Crea la primera desde el menú!
        </p>
      )}
      <div className="lista-partidas">
        {partidas?.map((p) => (
          <TarjetaPartida
            key={p.id}
            partida={p}
            config={config}
            nickname={nickname}
            abierta={abierta === p.id}
            onAbrir={setAbierta}
            onUnirse={unirse}
            enviando={enviando}
          />
        ))}
      </div>
    </section>
  );
}
