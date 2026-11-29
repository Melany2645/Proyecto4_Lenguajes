import { useEffect, useState } from "react";
import { conectar, consultarNickname, llamar } from "../servidor.js";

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
  }, [nickname]);

  async function enviar(evento) {
    evento.preventDefault();
    setEnviando(true);
    try {
      await conectar();
      const r = await llamar("auth:login", { nickname: nickname.trim() });
      onIngresar(r.nickname);
    } catch (error) {
      setEstado({ tipo: "error", texto: error.message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta estrecha">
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
  );
}
