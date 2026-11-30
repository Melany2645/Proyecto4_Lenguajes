import { useEffect, useState } from "react";
import { conectar, consultarNickname, llamar } from "../servidor.js";
import serpienteLogin from "../imagenes/Serpiente1-login.png";

/**
 * Autenticación por nickname.
 * Mientras el usuario escribe (con una pausa de 300 ms) se consulta al servidor si el
 * nickname está disponible; al enviar, el servidor lo reserva para esta conexión.
 *
 */
export default function Login({ config, onIngresar }) {
  const [nickname, setNickname] = useState("");
  const [estado, setEstado] = useState({ tipo: "neutro", texto: "" });
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const limpio = nickname.trim();
    if (!limpio) {
      setEstado({ tipo: "neutro", texto: "" });
      return undefined;
    }
    if (!new RegExp(config.nickname.patron).test(limpio)) {
      setEstado({
        tipo: "error",
        texto: "El nickname solo puede contener letras.",
      });
      return undefined;
    }
    setEstado({ tipo: "neutro", texto: "Verificando…" });
    let vigente = true;
    const temporizador = setTimeout(async () => {
      try {
        const r = await consultarNickname(limpio);
        if (vigente) {
          setEstado(
            r.disponible
              ? { tipo: "ok", texto: "Nickname disponible" }
              : { tipo: "error", texto: r.motivo },
          );
        }
      } catch (error) {
        if (vigente) setEstado({ tipo: "error", texto: error.message });
      }
    }, 300);
    return () => {
      vigente = false;
      clearTimeout(temporizador);
    };
  }, [nickname, config.nickname.patron]);

  async function enviar(evento) {
    evento.preventDefault();
    const limpio = nickname.trim();
    if (!new RegExp(config.nickname.patron).test(limpio)) {
      setEstado({
        tipo: "error",
        texto: "El nickname solo puede contener letras.",
      });
      return;
    }
    setEnviando(true);
    try {
      await conectar();
      const r = await llamar("auth:login", { nickname: limpio });
      onIngresar(r.nickname);
    } catch (error) {
      setEstado({ tipo: "error", texto: error.message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-escena">
      <section className="tarjeta estrecha login-tarjeta">
        <h1>🐍 Vs Snake</h1>
        <p className="sub">Elige un nickname para entrar al juego.</p>
        <form onSubmit={enviar}>
          <label htmlFor="nickname">Nickname</label>
          <input
            id="nickname"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={config.nickname.longitudMaxima}
            placeholder="Ej: SerpienteVeloz"
            autoComplete="off"
            autoFocus
          />
          <p className={`estado ${estado.tipo}`} role="status">
            {estado.texto ||
              `Entre ${config.nickname.longitudMinima} y ${config.nickname.longitudMaxima} caracteres.`}
          </p>
          <button
            type="submit"
            className="primario"
            disabled={enviando || estado.tipo !== "ok"}
          >
            {enviando ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </section>
      <img
        className="login-serpiente"
        src={serpienteLogin}
        alt=""
        aria-hidden="true"
      />
    </div>
  );
}
