const canvas = document.getElementById('tablero');
const ctx = canvas.getContext('2d');
const infoDiv = document.getElementById('info');
const listaJugadores = document.getElementById('listaJugadores');
const cronometroDiv = document.getElementById('cronometro');
const contadorComida = document.getElementById('contadorComida');

// Conectar con el backend
const socket = io(CONFIG.backendUrl);

let estadoJuego = {
    serpientes: [],
    comidas: [],
    venenos: [],
    tiempo: 0
};

// Escuchar actualizaciones del servidor
socket.on('actualizar_tablero', (datos) => {
    estadoJuego = datos;
    dibujarTablero();
    actualizarPanelInfo();
});

socket.on('connect', () => {
    infoDiv.innerText = "✅ Conectado al servidor";
    infoDiv.style.color = "#4CAF50";
});

socket.on('disconnect', () => {
    infoDiv.innerText = "❌ Desconectado del servidor";
    infoDiv.style.color = "#f44336";
});

// Función principal de dibujo
function dibujarTablero() {
    // Limpiar canvas
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const cs = CONFIG.cellSize;
    
    // Dibujar grid sutil
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 1;
    for (let i = 0; i <= canvas.width; i += cs) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }
    
    // Dibujar comida (RF014)
    estadoJuego.comidas.forEach(comida => {
        ctx.fillStyle = "red";
        ctx.beginPath();
        ctx.arc(comida.x * cs + cs/2, comida.y * cs + cs/2, cs/2 - 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Brillo
        ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
        ctx.beginPath();
        ctx.arc(comida.x * cs + cs/2 - 3, comida.y * cs + cs/2 - 3, 3, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Dibujar veneno (RF016)
    estadoJuego.venenos.forEach(veneno => {
        ctx.fillStyle = "#800080";
        ctx.fillRect(veneno.x * cs + 2, veneno.y * cs + 2, cs - 4, cs - 4);
        
        // Icono de calavera
        ctx.fillStyle = "white";
        ctx.font = `${cs - 4}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("X", veneno.x * cs + cs/2, veneno.y * cs + cs/2);
    });
    
    // Dibujar serpientes 
    estadoJuego.serpientes.forEach(snake => {
        snake.cuerpo.forEach((segmento, index) => {
            // Color del segmento 
            ctx.fillStyle = (snake.colores && snake.colores[index]) 
                ? snake.colores[index] 
                : snake.color;
            
            // Dibujar segmento
            ctx.fillRect(segmento.x * cs + 1, segmento.y * cs + 1, cs - 2, cs - 2);
            
            // Cabeza con borde
            if (index === 0) {
                ctx.strokeStyle = "white";
                ctx.lineWidth = 2;
                ctx.strokeRect(segmento.x * cs + 1, segmento.y * cs + 1, cs - 2, cs - 2);
                
                // Ojos
                ctx.fillStyle = "white";
                ctx.fillRect(segmento.x * cs + 4, segmento.y * cs + 4, 4, 4);
                ctx.fillRect(segmento.x * cs + cs - 8, segmento.y * cs + 4, 4, 4);
            }
        });
    });
}

function actualizarPanelInfo() {
    // Lista de jugadores
    listaJugadores.innerHTML = '';
    estadoJuego.serpientes.forEach(snake => {
        const div = document.createElement('div');
        div.className = 'jugador-item';
        div.innerHTML = `
            <div class="color-indicator" style="background: ${snake.color}"></div>
            <span>${snake.nombre}</span>
        `;
        listaJugadores.appendChild(div);
    });
    
    // Cronómetro
    const minutos = Math.floor(estadoJuego.tiempo / 60);
    const segundos = estadoJuego.tiempo % 60;
    cronometroDiv.innerText = `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
    
    // Contador de comida
    contadorComida.innerText = estadoJuego.comidas.length;
}