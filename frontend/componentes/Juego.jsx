import { useEffect, useRef, useState } from "react";
import { socket, llamar } from "../servidor.js";
import { colorHex, formatearTiempo } from "../utilidades.js";

/*
 * Visualización del juego
 *
 */

export default function Juego({ partida, config, nickname }) {
  const canvas = useRef(null);
  const [juego, setJuego] = useState(null);
  const [estado, setEstado] = useState("PREPARACION");
  const [listos, setListos] = useState([]);
  const [segundos, setSegundos] = useState(null);
  const [error, setError] = useState("");
  const [datosFinales, setDatosFinales] = useState(null);
  const pendiente = useRef(false);
  const ultimaDireccion = useRef(null);
  const juegoAnterior = useRef(null);

  useEffect(function () {
    let vigente = true;
    function preparacion(d) {
      setJuego(d.juego);
      setListos(d.jugadoresListos || []);
    }
    function preparados(d) {
      setListos(d.jugadoresListos);
    }
    function cuenta(d) {
      setEstado("CUENTA_REGRESIVA");
      setSegundos(d.segundos);
    }
    function inicio(d) {
      setEstado("EN_EJECUCION");
      setSegundos(null);
      setJuego(d.juego);
    }
    function actualizar(d) {
      setJuego(d.juego);
      setEstado("EN_EJECUCION");
    }
    function cancelar(d) {
      setEstado("PREPARACION");
      setSegundos(null);
      setListos([]);
      setError(d.mensaje);
    }
    function finalizado(d) {
      setEstado("FINALIZADA");
      setJuego(null);
      setDatosFinales(d);
    }
    const eventos = [
      ["juego:preparacion", preparacion],
      ["juego:listos", preparados],
      ["juego:cuentaRegresiva", cuenta],
      ["juego:iniciado", inicio],
      ["juego:actualizado", actualizar],
      ["juego:inicioCancelado", cancelar],
      ["juego:finalizado", finalizado],
    ];
    for (let i = 0; i < eventos.length; i++)
      socket.on(eventos[i][0], eventos[i][1]);
    llamar("juego:actual")
      .then(function (r) {
        if (vigente) {
          setJuego(r.juego);
          setEstado((actual) =>
            actual === "CUENTA_REGRESIVA" || actual === "EN_EJECUCION"
              ? actual
              : r.estado,
          );
          setListos(r.jugadoresListos);
        }
      })
      .catch((e) => {
        if (vigente) setError(e.message);
      });
    return function () {
      vigente = false;
      for (let i = 0; i < eventos.length; i++)
        socket.off(eventos[i][0], eventos[i][1]);
    };
  }, []);

  useEffect(
    function () {
      function teclado(e) {
        const tecla = e.key.toUpperCase();
        if (
          tecla === "U" &&
          estado === "PREPARACION" &&
          !listos.includes(nickname) &&
          !pendiente.current &&
          juego
        ) {
          pendiente.current = true;
          setError("");
          llamar("juego:listo")
            .catch((e) => setError(e.message))
            .finally(() => {
              pendiente.current = false;
            });
        }
        let direccion = null;
        if (e.key === "ArrowUp" || tecla === "W") direccion = "ARRIBA";
        if (e.key === "ArrowDown" || tecla === "S") direccion = "ABAJO";
        if (e.key === "ArrowLeft" || tecla === "A") direccion = "IZQUIERDA";
        if (e.key === "ArrowRight" || tecla === "D") direccion = "DERECHA";
        if (direccion !== null) {
          e.preventDefault();
          if (
            estado === "EN_EJECUCION" &&
            ultimaDireccion.current !== direccion
          ) {
            ultimaDireccion.current = direccion;
            llamar("juego:direccion", { direccion }).catch(() => {});
          }
        }
      }
      window.addEventListener("keydown", teclado);
      return () => window.removeEventListener("keydown", teclado);
    },
    [estado, listos, nickname, juego],
  );

  useEffect(
    function () {
      if (!juego || !canvas.current) return;
      let ctx = canvas.current.getContext("2d");
      let cs = 600 / juego.tablero.ancho;
      const anterior = juegoAnterior.current;
      const duracion = 1000 / (config.juego?.movimientosPorSegundo || 3);
      const inicio = performance.now();
      let animacion = null;

      function dibujar(progreso) {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, 600, 600);
        ctx.strokeStyle = "#252525";
        ctx.lineWidth = 0.5;
        for (let i = 0; i <= juego.tablero.ancho; i++) {
          ctx.beginPath();
          ctx.moveTo(i * cs, 0);
          ctx.lineTo(i * cs, 600);
          ctx.stroke();
        }
        for (let i = 0; i <= juego.tablero.alto; i++) {
          ctx.beginPath();
          ctx.moveTo(0, i * cs);
          ctx.lineTo(600, i * cs);
          ctx.stroke();
        }

        let comidas = juego.comidas || (juego.comida ? [juego.comida] : []);
        for (let i = 0; i < comidas.length; i++) {
          let c = comidas[i];
          let colorComida = c.color || "rojo";
          ctx.fillStyle = colorComida.startsWith("#")
            ? colorComida
            : colorHex(config.paleta, colorComida);
          ctx.beginPath();
          ctx.arc(
            (c.x + 0.5) * cs,
            (c.y + 0.5) * cs,
            cs * 0.35,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }

        for (let i = 0; i < (juego.venenos || []).length; i++) {
          let v = juego.venenos[i];
          ctx.fillStyle = "#800080";
          ctx.fillRect(v.x * cs + 1, v.y * cs + 1, cs - 2, cs - 2);
          ctx.fillStyle = "white";
          ctx.font = cs * 0.7 + "px Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("X", (v.x + 0.5) * cs, (v.y + 0.5) * cs);
        }

        for (let i = 0; i < juego.serpientes.length; i++) {
          let s = juego.serpientes[i];
          if (s.viva === false) continue;
          const sAnterior = anterior?.serpientes.find(
            (p) => p.nickname === s.nickname,
          );
          let inmovil = s.inmovilizadaHasta && Date.now() < s.inmovilizadaHasta;
          for (let j = 0; j < s.cuerpo.length; j++) {
            let p = s.cuerpo[j];
            let px = p.x;
            let py = p.y;
            const previo = sAnterior?.cuerpo[j];
            if (
              previo &&
              Math.abs(previo.x - p.x) <= 1 &&
              Math.abs(previo.y - p.y) <= 1
            ) {
              px = previo.x + (p.x - previo.x) * progreso;
              py = previo.y + (p.y - previo.y) * progreso;
            }
            let color = s.colores?.[j] || s.color;
            ctx.fillStyle = color.startsWith("#")
              ? color
              : colorHex(config.paleta, color);
            ctx.fillRect(px * cs + 1, py * cs + 1, cs - 2, cs - 2);
            if (j === 0) {
              ctx.strokeStyle =
                inmovil && Math.floor(Date.now() / 200) % 2 === 0
                  ? "#ff1744"
                  : "white";
              ctx.strokeRect(px * cs + 1, py * cs + 1, cs - 2, cs - 2);
              ctx.fillStyle = "white";
              ctx.fillRect(
                px * cs + cs * 0.2,
                py * cs + cs * 0.2,
                cs * 0.15,
                cs * 0.15,
              );
              ctx.fillRect(
                px * cs + cs * 0.65,
                py * cs + cs * 0.2,
                cs * 0.15,
                cs * 0.15,
              );
            }
          }
        }
      }

      function animar(ahora) {
        const progreso = Math.min(1, (ahora - inicio) / duracion);
        dibujar(progreso);
        if (progreso < 1) animacion = requestAnimationFrame(animar);
      }

      juegoAnterior.current = juego;
      animacion = requestAnimationFrame(animar);
      return () => {
        if (animacion !== null) cancelAnimationFrame(animacion);
      };
    },
    [juego, config],
  );

  if (datosFinales) {
    const serpientesOrdenadas = [...(datosFinales.serpientes || [])].sort(
      (a, b) => {
        if (a.posicionFinal && b.posicionFinal)
          return a.posicionFinal - b.posicionFinal;
        if (a.posicionFinal) return -1;
        if (b.posicionFinal) return 1;
        return b.largo - a.largo;
      },
    );

    let ganadores;
    const conPosicion = serpientesOrdenadas.filter(
      (s) => s.posicionFinal === 1,
    );
    if (conPosicion.length > 0) {
      ganadores = conPosicion;
    } else {
      const maxLargo = serpientesOrdenadas[0]?.largo || 0;
      ganadores = serpientesOrdenadas.filter((s) => s.largo === maxLargo);
    }

    return (
      <section style={{ textAlign: "center" }}>
        <div
          style={{
            background: "rgba(0,0,0,0.85)",
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: "#1a1a2e",
              border: "3px solid #43A047",
              borderRadius: 15,
              padding: 30,
              maxWidth: 600,
              width: "90%",
              textAlign: "center",
              boxShadow: "0 0 40px rgba(76,175,80,0.5)",
            }}
          >
            <h1 style={{ color: "#43A047", marginBottom: 15 }}>
              {" "}
              ¡Fin de la Partida!
            </h1>
            <p style={{ color: "#aaa", fontSize: "0.9rem", marginBottom: 15 }}>
              Partida: {datosFinales.idPartida || "N/A"} | Tipo:{" "}
              {datosFinales.tipo || "N/A"}
              {datosFinales.tipo === "TIEMPO"
                ? ` | Duración: ${datosFinales.variable}s`
                : ` | Largo objetivo: ${datosFinales.variable} celdas`}
              | Temática: {datosFinales.tematica || "N/A"}
            </p>
            <h2 style={{ color: "#FFD700", marginBottom: 20 }}>
              {ganadores.length === 1
                ? " Ganador: " + ganadores[0].nickname
                : " Empate entre: " +
                  ganadores.map((g) => g.nickname).join(", ")}
            </h2>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginBottom: 25,
              }}
            >
              <thead>
                <tr style={{ background: "#43A047", color: "white" }}>
                  <th style={{ padding: 10, border: "1px solid #333" }}>
                    Posición
                  </th>
                  <th style={{ padding: 10, border: "1px solid #333" }}>
                    Jugador
                  </th>
                  <th style={{ padding: 10, border: "1px solid #333" }}>
                    Largo Final
                  </th>
                  <th style={{ padding: 10, border: "1px solid #333" }}>🍎</th>
                  <th style={{ padding: 10, border: "1px solid #333" }}>☠️</th>
                </tr>
              </thead>
              <tbody>
                {serpientesOrdenadas.map((s, index) => {
                  const posicion = s.posicionFinal || index + 1;
                  const esGanador = posicion === 1;
                  return (
                    <tr
                      key={s.nickname}
                      style={{
                        background: esGanador
                          ? "rgba(255,215,0,0.2)"
                          : "transparent",
                      }}
                    >
                      <td
                        style={{
                          padding: 8,
                          border: "1px solid #333",
                          color: esGanador ? "#FFD700" : "white",
                          fontWeight: esGanador ? "bold" : "normal",
                        }}
                      >
                        {posicion === 1
                          ? "1° 🥇"
                          : posicion === 2
                            ? "2° 🥈"
                            : posicion === 3
                              ? "3° 🥉"
                              : posicion + "°"}
                      </td>
                      <td
                        style={{
                          padding: 8,
                          border: "1px solid #333",
                          color: colorHex(config.paleta, s.color),
                        }}
                      >
                        {s.nickname}
                      </td>
                      <td
                        style={{
                          padding: 8,
                          border: "1px solid #333",
                          color: "white",
                        }}
                      >
                        {s.largo}
                      </td>
                      <td
                        style={{
                          padding: 8,
                          border: "1px solid #333",
                          color: "white",
                        }}
                      >
                        {s.comidaConsumida || 0}
                      </td>
                      <td
                        style={{
                          padding: 8,
                          border: "1px solid #333",
                          color: "white",
                        }}
                      >
                        {s.venenoConsumido || 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <button
              onClick={() => window.location.reload()}
              style={{
                background: "#43A047",
                color: "white",
                border: "none",
                padding: "12px 30px",
                fontSize: "1.1rem",
                borderRadius: 8,
                cursor: "pointer",
              }}
            >
              Volver al menú
            </button>
          </div>
        </div>
      </section>
    );
  }

  const tipoRaw = (partida.tipo || "").toString().toUpperCase();
  const esLargo = tipoRaw === "LARGO" || tipoRaw === "LENGTH";

  return (
    <section>
      <h1>Partida {partida.id}</h1>
      <p role="status">
        {estado === "CUENTA_REGRESIVA"
          ? "La partida inicia en: " + segundos
          : estado === "EN_EJECUCION"
            ? "Utiliza las flechas para moverte"
            : estado === "FINALIZADA"
              ? "Partida finalizada"
              : listos.includes(nickname)
                ? "Esperando jugadores (" +
                  listos.length +
                  "/" +
                  partida.cantidadJugadores +
                  ")"
                : "Presiona U cuando estés listo"}
      </p>
      {error && <p role="alert">{error}</p>}
      <div
        style={{
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          alignItems: "flex-start",
        }}
      >
        <canvas
          ref={canvas}
          width={600}
          height={600}
          style={{
            width: "min(600px,100%)",
            background: "black",
            border: "3px solid #43A047",
            flexShrink: 0,
          }}
        />
        <aside style={{ flexShrink: 0, minWidth: 200 }}>
          <h3>Jugadores</h3>
          {juego?.serpientes.map((s) => (
            <p
              key={s.nickname}
              style={{
                whiteSpace: "nowrap",
                opacity: s.viva === false ? 0.4 : 1,
              }}
            >
              <span style={{ color: colorHex(config.paleta, s.color) }}>●</span>{" "}
              {s.nickname} {s.nickname === nickname ? "(tú)" : ""} —{" "}
              {s.cuerpo.length} celdas
              {s.inmovilizadaHasta && Date.now() < s.inmovilizadaHasta
                ? " (¡INMÓVIL!)"
                : ""}
              {s.viva === false ? " (ELIMINADO)" : ""}
            </p>
          ))}
          {esLargo ? (
            <>
              <h3>Largo objetivo</h3>
              <p>{partida.variable || partida.largoObjetivo || "N/A"} celdas</p>
            </>
          ) : (
            <>
              <h3>Tiempo</h3>
              <p>
                {typeof juego?.tiempo === "number"
                  ? formatearTiempo(juego.tiempo)
                  : "Pendiente"}
              </p>
            </>
          )}
          <h3>Comida</h3>
          <p>{juego?.comidas?.length ?? (juego?.comida ? 1 : 0)}</p>
          <h3>Veneno en tablero</h3>
          <p>{juego?.venenos?.length || 0}</p>
        </aside>
      </div>
    </section>
  );
}
