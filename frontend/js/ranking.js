import { backendUrl } from "../configuracion.js";

async function cargarRanking() {
  const estado = document.getElementById("estado");
  const tbody = document.getElementById("tabla");
  try {
    const res = await fetch(`${backendUrl}/api/ranking`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const datos = await res.json();
    if (!datos.length) {
      estado.innerText = "Aún no hay partidas registradas.";
      return;
    }
    estado.innerText = `${datos.length} partida(s) en el histórico.`;
    tbody.innerHTML = datos.map((r, i) => {
      const g = r.ganadores.map(
        (x) => `<span class="color-dot" style="background:${x.color}"></span>${x.nickname}`
      ).join(" / "); // empate -> varios
      return `<tr>
        <td>${i + 1}</td>
        <td class="ganador">${g}</td>
        <td>${r.ganadores[0].largo}</td>
        <td>${r.tematica}</td>
        <td>${r.tipo}</td>
        <td>${r.variable}</td>
        <td>${r.idPartida}</td>
        <td>${new Date(r.fecha).toLocaleString()}</td>
      </tr>`;
    }).join("");
  } catch (e) {
    estado.innerText = " Error al cargar ranking: " + e.message;
  }
}

cargarRanking();
setInterval(cargarRanking, 5000); // se refresca solo