import { io } from "socket.io-client";
const backend = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
export const socket = io(backend, { autoConnect: false, reconnection: false });
export async function consultar(ruta) {
  const respuesta = await fetch(backend + "/api/" + ruta);
  if (!respuesta.ok) throw new Error("No se pudo consultar el servidor.");
  return respuesta.json();
}
export function consultarNickname(nickname) {
  return consultar("nicknames/disponible?nickname=" + encodeURIComponent(nickname));
}
export function conectar() {
  return new Promise(function(resolve, reject) {
    if (socket.connected) { resolve(); return; }
    function limpiar() { socket.off("connect", listo); socket.off("connect_error", error); }
    function listo() { limpiar(); resolve(); }
    function error(e) { limpiar(); reject(e); }
    socket.once("connect", listo); socket.once("connect_error", error); socket.connect();
  });
}
export function llamar(evento, datos = {}) {
  return new Promise(function(resolve, reject) {
    if (!socket.connected) { reject(new Error("Servidor desconectado")); return; }
    socket.timeout(5000).emit(evento, datos, function(error, r) {
      if (error) { reject(error); return; }
      if (!r || !r.ok) { reject(new Error(r?.error?.mensaje || "Error del servidor")); return; }
      resolve(r);
    });
  });
}
