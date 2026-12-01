const canvas = document.getElementById("tablero");
const ctx = canvas.getContext("2d");

const infoDiv = document.getElementById("info");
const listaJugadores = document.getElementById("listaJugadores");
const cronometroDiv = document.getElementById("cronometro");
const contadorComida = document.getElementById("contadorComida");
const contadorVeneno = document.getElementById("contadorVeneno");

const modalFinPartida = document.getElementById("modalFinPartida");
const infoPartidaDiv = document.getElementById("infoPartida");
const ganadorTexto = document.getElementById("ganadorTexto");
const tablaResultados = document.getElementById("tablaResultados");
const btnVolverMenu = document.getElementById("btnVolverMenu");

// Conexion con el servidor.
const socket = io(CONFIG.backendUrl);

let estadoPartida = "PREPARACION";
let jugadorListo = false;
let autenticado = false;

let estadoJuego = {
    tablero: {
        ancho: 22,
        alto: 22
    },
    serpientes: [],
    comidas: [],
    venenos: [],
    tiempo: 0
};

/**
 * F: Mostrar un mensaje en la interfaz.
 * E: Mensaje y color.
 * S: Ninguna.
 * R: Ninguna.
 */
function mostrarMensaje(mensaje, color) {

    infoDiv.innerText = mensaje;
    infoDiv.style.color = color;

}

/**
 * F: Mostrar la conexion con el servidor.
 * E: Ninguna.
 * S: Ninguna.
 * R: El servidor debe estar disponible.
 */
socket.on("connect", function () {

    mostrarMensaje(
        "Conectado al servidor. Esperando autenticacion...",
        "#4CAF50"
    );

});

/**
 * F: Informar una desconexion.
 * E: Ninguna.
 * S: Ninguna.
 * R: Ninguna.
 */
socket.on("disconnect", function () {

    autenticado = false;
    jugadorListo = false;

    mostrarMensaje(
        "Desconectado del servidor",
        "#f44336"
    );

});

/**
 * F: Registrar el nickname en la conexion.
 * E: Nickname y funcion opcional.
 * S: Ninguna.
 * R: El servidor debe estar conectado.
 */
function autenticarJugador(nickname, alAutenticar) {

    socket.emit("auth:login", {

        nickname: nickname

    }, function (respuesta) {

        if (respuesta.ok === true) {

            autenticado = true;

            mostrarMensaje(
                "Jugador conectado: " + nickname,
                "#4CAF50"
            );

            if (typeof alAutenticar === "function") {

                alAutenticar();

            }

        } else {

            mostrarMensaje(
                respuesta.error.mensaje,
                "#f44336"
            );

        }

    });

}

/**
 * F: Obtener el estado actual de la partida.
 * E: Ninguna.
 * S: Ninguna.
 * R: El jugador debe pertenecer a una partida.
 */
function solicitarJuego() {

    socket.emit("juego:actual", {}, function (respuesta) {

        if (respuesta.ok === true) {

            estadoPartida = respuesta.estado;

            recibirEstado(respuesta.juego);

        } else {

            mostrarMensaje(
                respuesta.error.mensaje,
                "#f44336"
            );

        }

    });

}

/**
 * F: Recibir el tablero inicial.
 * E: Datos del juego.
 * S: Ninguna.
 * R: La partida debe estar preparada.
 */
socket.on("juego:preparacion", function (datos) {

    estadoPartida = "PREPARACION";

    jugadorListo = false;

    recibirEstado(datos.juego);

    mostrarMensaje(
        "Presiona U cuando estes listo",
        "#FFD700"
    );

});

/**
 * F: Mostrar la cantidad de jugadores listos.
 * E: Datos de los jugadores.
 * S: Ninguna.
 * R: Ninguna.
 */
socket.on("juego:listos", function (datos) {

    mostrarMensaje(

        "Jugadores listos: " +
        datos.jugadoresListos.length +
        " / " +
        datos.total,

        "#FFD700"

    );

});

/**
 * F: Mostrar la cuenta regresiva.
 * E: Segundos restantes.
 * S: Ninguna.
 * R: Todos los jugadores deben estar listos.
 */
socket.on("juego:cuentaRegresiva", function (datos) {

    estadoPartida = "CUENTA_REGRESIVA";

    mostrarMensaje(
        "La partida inicia en: " + datos.segundos,
        "#FFD700"
    );

});

/**
 * F: Informar la cancelacion del inicio.
 * E: Datos del servidor.
 * S: Ninguna.
 * R: Ninguna.
 */
socket.on("juego:inicioCancelado", function (datos) {

    estadoPartida = "PREPARACION";

    jugadorListo = false;

    mostrarMensaje(
        datos.mensaje + " Presiona U nuevamente.",
        "#f44336"
    );

});

/**
 * F: Iniciar la visualizacion de la partida.
 * E: Datos iniciales.
 * S: Ninguna.
 * R: La cuenta regresiva debe finalizar.
 */
socket.on("juego:iniciado", function (datos) {

    estadoPartida = "EN_EJECUCION";

    recibirEstado(datos.juego);

    mostrarMensaje(
        "Partida iniciada. Utiliza las flechas.",
        "#4CAF50"
    );

});

/**
 * F: Recibir las actualizaciones del tablero.
 * E: Datos del servidor.
 * S: Ninguna.
 * R: La partida debe estar en ejecucion.
 */
socket.on("juego:actualizado", function (datos) {

    recibirEstado(datos.juego);

});

/**
 * F: Recibir una cancelacion de la partida.
 * E: Datos de cancelacion.
 * S: Ninguna.
 * R: Ninguna.
 */
socket.on("partida:cancelada", function () {

    estadoPartida = "CANCELADA";

    jugadorListo = false;

    mostrarMensaje(
        "La partida fue cancelada",
        "#f44336"
    );

});

/**
 * F: Adaptar los datos recibidos del servidor.
 * E: Estado del juego.
 * S: Ninguna.
 * R: Los datos deben existir.
 */
function recibirEstado(datos) {

    if (!datos) {

        return;

    }

    if (datos.tablero) {

        estadoJuego.tablero = datos.tablero;

    }

    if (datos.serpientes) {

        estadoJuego.serpientes = datos.serpientes;

    }

    // Adaptar la comida del backend.
    estadoJuego.comidas = [];

    if (Array.isArray(datos.comidas)) {

        estadoJuego.comidas = datos.comidas;

    } else {

        if (datos.comida) {

            estadoJuego.comidas.push(datos.comida);

        }

    }

    // Conservar compatibilidad con el veneno.
    if (Array.isArray(datos.venenos)) {

        estadoJuego.venenos = datos.venenos;

    }

    if (typeof datos.tiempo === "number") {

        estadoJuego.tiempo = datos.tiempo;

    }

    dibujarTablero();

    actualizarPanelInfo();

}

/**
 * F: Detectar las teclas del jugador.
 * E: Evento del teclado.
 * S: Ninguna.
 * R: El jugador debe estar autenticado.
 */
document.addEventListener("keydown", function (evento) {

    let tecla = evento.key.toUpperCase();

    if (autenticado === false) {

        return;

    }

    // RF010: Preparar al jugador.
    if (tecla === "U") {

        if (estadoPartida === "PREPARACION" &&
            jugadorListo === false) {

            jugadorListo = true;

            socket.emit("juego:listo", {}, function (respuesta) {

                if (respuesta.ok === false) {

                    jugadorListo = false;

                    mostrarMensaje(
                        respuesta.error.mensaje,
                        "#f44336"
                    );

                }

            });

        }

        return;

    }

    // RF012: Movimiento de las serpientes.
    let direccion = null;

    if (tecla === "ARROWUP") {

        direccion = "ARRIBA";

    }

    if (tecla === "ARROWDOWN") {

        direccion = "ABAJO";

    }

    if (tecla === "ARROWLEFT") {

        direccion = "IZQUIERDA";

    }

    if (tecla === "ARROWRIGHT") {

        direccion = "DERECHA";

    }

    if (direccion !== null) {

        evento.preventDefault();

        if (estadoPartida === "EN_EJECUCION") {

            socket.emit("juego:direccion", {

                direccion: direccion

            });

        }

    }

});

/**
 * F: Convertir los colores a colores CSS.
 * E: Color.
 * S: Color valido.
 * R: Ninguna.
 */
function obtenerColor(color) {

    if (color === "verde") {
        return "#4CAF50";
    }

    if (color === "rojo") {
        return "#f44336";
    }

    if (color === "azul") {
        return "#2196F3";
    }

    if (color === "amarillo") {
        return "#FFD700";
    }

    if (color === "morado") {
        return "#9C27B0";
    }

    if (color === "naranja") {
        return "#FF9800";
    }

    if (color === "rosa") {
        return "#E91E63";
    }

    if (color === "celeste") {
        return "#00BCD4";
    }

    if (color === "blanco") {
        return "#FFFFFF";
    }

    return color;

}

/**
 * F: Dibujar el tablero y sus elementos.
 * E: Ninguna.
 * S: Ninguna.
 * R: El tablero debe existir.
 */
function dibujarTablero() {

    ctx.fillStyle = "#000";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // RF011: Calcular el tamaño de las celdas.
    let anchoCelda =
        canvas.width / estadoJuego.tablero.ancho;

    let altoCelda =
        canvas.height / estadoJuego.tablero.alto;

    let cs = Math.min(anchoCelda, altoCelda);

    // Dibujar las lineas del tablero.
    ctx.strokeStyle = "#222";

    ctx.lineWidth = 1;

    for (let x = 0; x <= estadoJuego.tablero.ancho; x++) {

        ctx.beginPath();

        ctx.moveTo(x * cs, 0);

        ctx.lineTo(x * cs, estadoJuego.tablero.alto * cs);

        ctx.stroke();

    }

    for (let y = 0; y <= estadoJuego.tablero.alto; y++) {

        ctx.beginPath();

        ctx.moveTo(0, y * cs);

        ctx.lineTo(estadoJuego.tablero.ancho * cs, y * cs);

        ctx.stroke();

    }

    // RF014: Dibujar la comida.
    for (let i = 0; i < estadoJuego.comidas.length; i++) {

        let comida = estadoJuego.comidas[i];

        ctx.fillStyle = "red";

        ctx.beginPath();

        ctx.arc(

            comida.x * cs + cs / 2,
            comida.y * cs + cs / 2,
            cs * 0.35,
            0,
            Math.PI * 2

        );

        ctx.fill();

        // Brillo de la comida.
        ctx.fillStyle = "rgba(255, 255, 255, 0.3)";

        ctx.beginPath();

        ctx.arc(

            comida.x * cs + cs * 0.4,
            comida.y * cs + cs * 0.4,
            cs * 0.12,
            0,
            Math.PI * 2

        );

        ctx.fill();

    }

    // RF016: Dibujar veneno.
    for (let i = 0; i < estadoJuego.venenos.length; i++) {

        let veneno = estadoJuego.venenos[i];

        ctx.fillStyle = "#800080";

        ctx.fillRect(

            veneno.x * cs + 1,
            veneno.y * cs + 1,
            cs - 2,
            cs - 2

        );

        ctx.fillStyle = "white";

        ctx.font = Math.floor(cs * 0.7) + "px Arial";

        ctx.textAlign = "center";

        ctx.textBaseline = "middle";

        ctx.fillText(

            "X",
            veneno.x * cs + cs / 2,
            veneno.y * cs + cs / 2

        );

    }

    // Dibujar las serpientes.
    for (let i = 0; i < estadoJuego.serpientes.length; i++) {

        let serpiente = estadoJuego.serpientes[i];

        let inmovil = serpiente.inmovilizadaHasta && Date.now() < serpiente.inmovilizadaHasta;

        for (let j = 0; j < serpiente.cuerpo.length; j++) {

            let segmento = serpiente.cuerpo[j];

            let color = serpiente.color;

            // Compatibilidad con Fruit Mix.
            if (serpiente.colores && serpiente.colores[j]) {

                color = serpiente.colores[j];

            }

            ctx.fillStyle = obtenerColor(color);

            ctx.fillRect(

                segmento.x * cs + 1,
                segmento.y * cs + 1,
                cs - 2,
                cs - 2

            );

            // Dibujar la cabeza.
            if (j === 0) {

                if (inmovil && Math.floor(Date.now() / 200) % 2 === 0) {

                    ctx.strokeStyle = "#ff1744";

                } else {

                    ctx.strokeStyle = "white";

                }

                ctx.lineWidth = 1;

                ctx.strokeRect(

                    segmento.x * cs + 1,
                    segmento.y * cs + 1,
                    cs - 2,
                    cs - 2

                );

                // Dibujar los ojos.
                ctx.fillStyle = "white";

                ctx.fillRect(

                    segmento.x * cs + cs * 0.2,
                    segmento.y * cs + cs * 0.2,
                    cs * 0.15,
                    cs * 0.15

                );

                ctx.fillRect(

                    segmento.x * cs + cs * 0.65,
                    segmento.y * cs + cs * 0.2,
                    cs * 0.15,
                    cs * 0.15

                );

            }

        }

    }

}

/**
 * F: Actualizar el panel de informacion.
 * E: Ninguna.
 * S: Ninguna.
 * R: Ninguna.
 */
function actualizarPanelInfo() {

    listaJugadores.innerHTML = "";

    for (let i = 0; i < estadoJuego.serpientes.length; i++) {

        let serpiente = estadoJuego.serpientes[i];

        let div = document.createElement("div");

        div.className = "jugador-item";

        let indicador = document.createElement("div");

        indicador.className = "color-indicator";

        indicador.style.background =
            obtenerColor(serpiente.color);

        let nombre = document.createElement("span");

        let estadoTexto = "";

        if (serpiente.inmovilizadaHasta && Date.now() < serpiente.inmovilizadaHasta) {

            estadoTexto = " (¡INMÓVIL!)";

        }

        let statsTexto = "";

        if (serpiente.comidaConsumida !== undefined) {

            statsTexto += " 🍎" + serpiente.comidaConsumida;

        }

        if (serpiente.venenoConsumido !== undefined && serpiente.venenoConsumido > 0) {

            statsTexto += " ☠️" + serpiente.venenoConsumido;

        }

        nombre.innerText =
            (serpiente.nickname || serpiente.nombre) +
            estadoTexto +
            statsTexto;

        div.appendChild(indicador);

        div.appendChild(nombre);

        listaJugadores.appendChild(div);

    }

    // Mostrar el cronometro.
    let minutos = Math.floor(estadoJuego.tiempo / 60);

    let segundos = Math.floor(estadoJuego.tiempo % 60);

    cronometroDiv.innerText =

        minutos.toString().padStart(2, "0") +

        ":" +

        segundos.toString().padStart(2, "0");

    // Mostrar la cantidad de comida.
    contadorComida.innerText = estadoJuego.comidas.length;

    contadorVeneno.innerText = estadoJuego.venenos.length;

}

/**
 * F: Mostrar el modal con los resultados finales.
 * E: Datos de la partida finalizada.
 * S: Ninguna.
 * R: Ninguna.
 */
function mostrarFinPartida(datos) {
    if (!datos || !datos.serpientes) return;

    const serpientesOrdenadas = [...datos.serpientes].sort(function(a, b) {
        if (a.posicionFinal && b.posicionFinal) return a.posicionFinal - b.posicionFinal;
        if (a.posicionFinal) return -1;
        if (b.posicionFinal) return 1;
        return b.largo - a.largo;
    });
    const conPosicion = serpientesOrdenadas.filter(s => s.posicionFinal === 1);
    const maxLargo = serpientesOrdenadas[0] ? serpientesOrdenadas[0].largo : 0;
    const ganadores = conPosicion.length > 0
        ? conPosicion
        : serpientesOrdenadas.filter(s => s.largo === maxLargo);

    if (ganadores.length === 1) {
        ganadorTexto.innerText = "🏆 Ganador: " + ganadores[0].nickname;
    } else {
        ganadorTexto.innerText = "🤝 Empate entre: " + ganadores.map(g => g.nickname).join(", ");
    }

    infoPartidaDiv.innerText = "Partida: " + (datos.idPartida || "N/A") + " | Tipo: " + (datos.tipo || "N/A") + " | Temática: " + (datos.tematica || "N/A");

    tablaResultados.innerHTML = "";
    serpientesOrdenadas.forEach(function(s, index) {
        const posicion = s.posicionFinal || index + 1;
        const esGanador = posicion === 1;
        const etiquetaPosicion = posicion === 1 ? "1° 🥇"
            : posicion === 2 ? "2° 🥈"
            : posicion === 3 ? "3° 🥉"
            : posicion + "°";
        const fila = document.createElement("tr");
        fila.style.background = esGanador ? "rgba(255,215,0,0.2)" : "transparent";
        fila.innerHTML =
            '<td style="padding: 8px; border: 1px solid #333; color: ' + (esGanador ? "#FFD700" : "white") + ';">' + etiquetaPosicion + '</td>' +
            '<td style="padding: 8px; border: 1px solid #333; color: ' + s.color + ';">' + s.nickname + '</td>' +
            '<td style="padding: 8px; border: 1px solid #333; color: white;">' + s.largo + '</td>' +
            '<td style="padding: 8px; border: 1px solid #333; color: white;">' + (s.comidaConsumida || 0) + '</td>' +
            '<td style="padding: 8px; border: 1px solid #333; color: white;">' + (s.venenoConsumido || 0) + '</td>';
        tablaResultados.appendChild(fila);
    });

    modalFinPartida.style.display = "flex";
}

/**
 * F: Ocultar el modal de fin de partida.
 * E: Ninguna.
 * S: Ninguna.
 * R: Ninguna.
 */
function ocultarFinPartida() {
    modalFinPartida.style.display = "none";
}

socket.on("juego:finalizado", function(datos) {
    estadoPartida = "FINALIZADA";
    mostrarFinPartida(datos);
});

if (btnVolverMenu) {
    btnVolverMenu.addEventListener("click", function() {
        ocultarFinPartida();
        window.location.reload();
    });
}

// Dibujar el tablero inicial.
dibujarTablero();