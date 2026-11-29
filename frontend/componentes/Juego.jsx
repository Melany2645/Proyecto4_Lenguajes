import { useEffect, useRef, useState } from "react";
import { socket, llamar } from "../servidor.js";
import { colorHex, formatearTiempo } from "../utilidades.js";

export default function Juego({ partida, config, nickname }) {
  const canvas = useRef(null);
  const [juego, setJuego] = useState(null);
  const [estado, setEstado] = useState("PREPARACION");
  const [listos, setListos] = useState([]);
  const [segundos, setSegundos] = useState(null);
  const [error, setError] = useState("");
  const pendiente = useRef(false);
  useEffect(function() {
    let vigente = true;
    function preparacion(d) { setJuego(d.juego); setListos(d.jugadoresListos || []); }
    function preparados(d) { setListos(d.jugadoresListos); }
    function cuenta(d) { setEstado("CUENTA_REGRESIVA"); setSegundos(d.segundos); }
    function inicio(d) { setEstado("EN_EJECUCION"); setSegundos(null); setJuego(d.juego); }
    function actualizar(d) { setJuego(d.juego); setEstado("EN_EJECUCION"); }
    function cancelar(d) { setEstado("PREPARACION"); setSegundos(null); setListos([]); setError(d.mensaje); }
    const eventos = [["juego:preparacion",preparacion],["juego:listos",preparados],["juego:cuentaRegresiva",cuenta],["juego:iniciado",inicio],["juego:actualizado",actualizar],["juego:inicioCancelado",cancelar]];
    for (let i=0;i<eventos.length;i++) socket.on(eventos[i][0],eventos[i][1]);
    llamar("juego:actual").then(function(r) { if(vigente) { setJuego(r.juego); setEstado(actual => actual === "CUENTA_REGRESIVA" || actual === "EN_EJECUCION" ? actual : r.estado); setListos(r.jugadoresListos); } }).catch(e => {if(vigente) setError(e.message);});
    return function() { vigente=false; for(let i=0;i<eventos.length;i++) socket.off(eventos[i][0],eventos[i][1]); };
  }, []);
  useEffect(function() {
    function teclado(e) {
      if(e.repeat) return;
      if(e.key.toUpperCase()==="U" && estado==="PREPARACION" && !listos.includes(nickname) && !pendiente.current && juego) {
        pendiente.current=true; setError("");
        llamar("juego:listo").catch(e=>setError(e.message)).finally(()=>{pendiente.current=false;});
      }
      let direccion=null;
      if(e.key==="ArrowUp") direccion="ARRIBA";
      if(e.key==="ArrowDown") direccion="ABAJO";
      if(e.key==="ArrowLeft") direccion="IZQUIERDA";
      if(e.key==="ArrowRight") direccion="DERECHA";
      if(direccion!==null) { e.preventDefault(); if(estado==="EN_EJECUCION") llamar("juego:direccion",{direccion}).catch(()=>{}); }
    }
    window.addEventListener("keydown",teclado);
    return ()=>window.removeEventListener("keydown",teclado);
  },[estado,listos,nickname,juego]);
  useEffect(function() {
    if(!juego || !canvas.current) return;
    let ctx=canvas.current.getContext("2d");
    let cs=600/juego.tablero.ancho;
    ctx.fillStyle="#000"; ctx.fillRect(0,0,600,600);
    ctx.strokeStyle="#252525"; ctx.lineWidth=0.5;
    for(let i=0;i<=juego.tablero.ancho;i++) {ctx.beginPath();ctx.moveTo(i*cs,0);ctx.lineTo(i*cs,600);ctx.stroke();}
    for(let i=0;i<=juego.tablero.alto;i++) {ctx.beginPath();ctx.moveTo(0,i*cs);ctx.lineTo(600,i*cs);ctx.stroke();}
    let comidas=juego.comidas || (juego.comida ? [juego.comida] : []);
    for(let i=0;i<comidas.length;i++) {let c=comidas[i];ctx.fillStyle="red";ctx.beginPath();ctx.arc((c.x+.5)*cs,(c.y+.5)*cs,cs*.35,0,Math.PI*2);ctx.fill();}
    let venenos=juego.venenos || [];
    for(let i=0;i<venenos.length;i++) {let v=venenos[i];ctx.fillStyle="#800080";ctx.fillRect(v.x*cs+1,v.y*cs+1,cs-2,cs-2);ctx.fillStyle="white";ctx.font=cs*.7+"px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("X",(v.x+.5)*cs,(v.y+.5)*cs);}
    for(let i=0;i<juego.serpientes.length;i++) {let s=juego.serpientes[i];for(let j=0;j<s.cuerpo.length;j++) {let p=s.cuerpo[j];let color=s.colores?.[j] || s.color;ctx.fillStyle=color.startsWith("#")?color:colorHex(config.paleta,color);ctx.fillRect(p.x*cs+1,p.y*cs+1,cs-2,cs-2);if(j===0){ctx.strokeStyle="white";ctx.strokeRect(p.x*cs+1,p.y*cs+1,cs-2,cs-2);ctx.fillStyle="white";ctx.fillRect((p.x+.2)*cs,(p.y+.2)*cs,cs*.15,cs*.15);ctx.fillRect((p.x+.65)*cs,(p.y+.2)*cs,cs*.15,cs*.15);}}}
  },[juego,config]);
  return <section><h1>Partida {partida.id}</h1><p role="status">{estado==="CUENTA_REGRESIVA" ? "La partida inicia en: "+segundos : estado==="EN_EJECUCION" ? "Utiliza las flechas para moverte" : listos.includes(nickname) ? "Esperando jugadores ("+listos.length+"/"+partida.cantidadJugadores+")" : "Presiona U cuando estés listo"}</p>{error && <p role="alert">{error}</p>}
    <div style={{display:"flex",gap:16,flexWrap:"wrap",alignItems:"flex-start"}}><canvas ref={canvas} width={600} height={600} style={{width:"min(600px,100%)",background:"black",border:"3px solid #43A047"}}/><aside><h3>Jugadores</h3>{juego?.serpientes.map(s=><p key={s.nickname}><span style={{color:colorHex(config.paleta,s.color)}}>●</span> {s.nickname} {s.nickname===nickname?"(tú)":""} — {s.cuerpo.length} celdas</p>)}<h3>Tiempo</h3><p>{typeof juego?.tiempo==="number"?formatearTiempo(juego.tiempo):"Pendiente"}</p><h3>Comida</h3><p>{juego?.comidas?.length ?? (juego?.comida?1:0)}</p></aside></div></section>;
}
