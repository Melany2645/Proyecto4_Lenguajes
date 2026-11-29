import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { consultar, socket } from "./servidor.js";
import Login from "./vistas/Login.jsx";
import Menu from "./vistas/Menu.jsx";
import CrearPartida from "./vistas/CrearPartida.jsx";
import ListaPartidas from "./vistas/ListaPartidas.jsx";
import Sala from "./vistas/Sala.jsx";
import Juego from "./componentes/Juego.jsx";
import "./estilos.css";
function App() {
  const [config, setConfig] = useState(null);
  const [nickname, setNickname] = useState("");
  const [vista, setVista] = useState("login");
  const [partida, setPartida] = useState(null);
  const [aviso, setAviso] = useState("");
  useEffect(function() {
    consultar("config").then(setConfig).catch(e => setAviso(e.message));
    function cambio(p) { setPartida(p); }
    function entrar(p) { setPartida(p); setVista("juego"); }
    function cancelar(d) { setAviso(d.motivo || "Partida cancelada"); setPartida(null); setVista("menu"); }
    function desconectar() { setNickname(""); setPartida(null); setVista("login"); setAviso("Conexión perdida. Ingresa nuevamente."); }
    socket.on("partida:actualizada", cambio); socket.on("partida:entrando", entrar);
    socket.on("partida:cancelada", cancelar); socket.on("disconnect", desconectar);
    return function() { socket.off("partida:actualizada", cambio); socket.off("partida:entrando", entrar); socket.off("partida:cancelada", cancelar); socket.off("disconnect", desconectar); };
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
      {vista === "ranking" && <><button onClick={menu}>Volver</button><iframe title="Ranking" src="/ranking.html" style={{width:"100%",height:600,border:0}} /></>}
    </>}
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
