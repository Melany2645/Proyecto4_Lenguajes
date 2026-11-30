import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { backendUrl } from "./configuracion.js";
import { consultar, socket } from "./servidor.js";
import Login from "./vistas/Login.jsx";
import Menu from "./vistas/Menu.jsx";
import CrearPartida from "./vistas/CrearPartida.jsx";
import ListaPartidas from "./vistas/ListaPartidas.jsx";
import Sala from "./vistas/Sala.jsx";
import Juego from "./componentes/Juego.jsx";
import "./estilos.css";

function Ranking() {
  const [datos, setDatos] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  const cargar = async () => {
    try {
      const res = await fetch(backendUrl + "/api/ranking");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const json = await res.json();
      setDatos(Array.isArray(json) ? json : []);
      setError("");
    } catch (e) {
      setError("Error al cargar ranking: " + e.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    const id = setInterval(cargar, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <section style={{ padding: 20 }}>
      <h1 style={{ color: "#4CAF50" }}>Ranking histórico</h1>
      {cargando && <p>Cargando...</p>}
      {error && <p style={{ color: "#f44336" }}>{error}</p>}
      {!cargando && !error && datos.length === 0 && (
        <p>Aún no hay partidas registradas.</p>
      )}
      {!cargando && !error && datos.length > 0 && (
        <>
          <p>{datos.length} partida(s) en el histórico.</p>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 20 }}>
            <thead>
              <tr style={{ background: "#1b1b1b", color: "#4CAF50" }}>
                <th style={{ padding: 12, borderBottom: "1px solid #333", textAlign: "left" }}>#</th>
                <th style={{ padding: 12, borderBottom: "1px solid #333", textAlign: "left" }}>Ganador</th>
                <th style={{ padding: 12, borderBottom: "1px solid #333", textAlign: "left" }}>Largo</th>
                <th style={{ padding: 12, borderBottom: "1px solid #333", textAlign: "left" }}>Temática</th>
                <th style={{ padding: 12, borderBottom: "1px solid #333", textAlign: "left" }}>Tipo</th>
                <th style={{ padding: 12, borderBottom: "1px solid #333", textAlign: "left" }}>Variable</th>
                <th style={{ padding: 12, borderBottom: "1px solid #333", textAlign: "left" }}>Partida</th>
                <th style={{ padding: 12, borderBottom: "1px solid #333", textAlign: "left" }}>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {datos.map((r, i) => {
                const g = (r.ganadores || []).map(
                  (x) => `${x.nickname} (${x.color || "?"})`
                ).join(" / ");
                return (
                  <tr key={r.idPartida || i} style={{ borderBottom: "1px solid #333" }}
                      onMouseOver={(e) => e.currentTarget.style.background = "#222"}
                      onMouseOut={(e) => e.currentTarget.style.background = "transparent"}>
                    <td style={{ padding: 12 }}>{i + 1}</td>
                    <td style={{ padding: 12, color: "#FFD700", fontWeight: "bold" }}>{g}</td>
                    <td style={{ padding: 12 }}>{r.ganadores?.[0]?.largo ?? "-"}</td>
                    <td style={{ padding: 12 }}>{r.tematica ?? "-"}</td>
                    <td style={{ padding: 12 }}>{r.tipo ?? "-"}</td>
                    <td style={{ padding: 12 }}>{r.variable ?? "-"}</td>
                    <td style={{ padding: 12 }}>{r.idPartida ?? "-"}</td>
                    <td style={{ padding: 12 }}>{new Date(r.fecha).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

function App() {
  const [config, setConfig] = useState(null);
  const [nickname, setNickname] = useState("");
  const [vista, setVista] = useState("login");
  const [partida, setPartida] = useState(null);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    document.body.dataset.vista = vista;
    return () => {
      delete document.body.dataset.vista;
    };
  }, [vista]);

  useEffect(function() {
    consultar("config").then(setConfig).catch(e => setAviso(e.message));
    function cambio(p) { setPartida(p); }
    function entrar(p) { setPartida(p); setVista("juego"); }
    function cancelar(d) { setAviso(d.motivo || "Partida cancelada"); setPartida(null); setVista("menu"); }
    function desconectar() { setNickname(""); setPartida(null); setVista("login"); setAviso("Conexión perdida. Ingresa nuevamente."); }
    socket.on("partida:actualizada", cambio);
    socket.on("partida:entrando", entrar);
    socket.on("partida:cancelada", cancelar);
    socket.on("disconnect", desconectar);
    return function() {
      socket.off("partida:actualizada", cambio);
      socket.off("partida:entrando", entrar);
      socket.off("partida:cancelada", cancelar);
      socket.off("disconnect", desconectar);
    };
  }, []);

  function menu() { setVista("menu"); }
  function sala(p) { setPartida(p); setVista("sala"); }

  return <main className="app">
    {nickname && <div className="barra">Vs Snake <span>{nickname}</span></div>}
    {aviso && <p role="alert">{aviso} <button onClick={() => setAviso("")}>Cerrar</button></p>}
    {!config ? <p>Cargando configuración del servidor...</p> : <>
      {vista === "login" && <Login config={config} onIngresar={n => {setNickname(n); setAviso(""); menu();}} />}
      {vista === "menu" && <Menu onElegir={setVista} />}
      {vista === "crear" && <CrearPartida config={config} onCreada={sala} onVolver={menu} />}
      {vista === "unirse" && <ListaPartidas config={config} nickname={nickname} onUnido={sala} onVolver={menu} />}
      {vista === "sala" && partida && <Sala partida={partida} config={config} nickname={nickname} onSalio={menu} />}
      {vista === "juego" && partida && <Juego partida={partida} config={config} nickname={nickname} />}
      {vista === "ranking" && <><button onClick={menu}>Volver</button><Ranking /></>}
    </>}
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);