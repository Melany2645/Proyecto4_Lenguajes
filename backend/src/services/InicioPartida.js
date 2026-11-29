/**
 * Controla la preparacion y la cuenta regresiva
 * de una partida.
 */

export class InicioPartida {

  constructor(config) {

    this.segundos = config.juego.cuentaRegresivaSegundos;
    this.intervalo = null;
    this.jugadoresListos = [];

  }

  /**
   * F: Registrar un jugador que esta listo.
   * E: Nickname del jugador.
   * S: Verdadero o falso.
   * R: No registrar jugadores repetidos.
   */
  marcarListo(nickname) {

    for (let i = 0; i < this.jugadoresListos.length; i++) {

      if (this.jugadoresListos[i] === nickname) {
        return false;
      }

    }

    this.jugadoresListos.push(nickname);

    return true;
  }

  /**
   * F: Verificar si todos los jugadores estan listos.
   * E: Arreglo de jugadores de la partida.
   * S: Verdadero o falso.
   * R: Todos los jugadores deben estar listos.
   */
  todosListos(jugadores) {

    if (jugadores.length === 0) {
      return false;
    }

    for (let i = 0; i < jugadores.length; i++) {

      let encontrado = false;

      for (let j = 0; j < this.jugadoresListos.length; j++) {

        if (jugadores[i].nickname === this.jugadoresListos[j]) {
          encontrado = true;
        }

      }

      if (encontrado === false) {
        return false;
      }

    }

    return true;
  }

  /**
   * F: Iniciar la cuenta regresiva.
   * E: Funciones de actualizacion y finalizacion.
   * S: No retorna valores.
   * R: No iniciar dos temporizadores simultaneos.
   */
  iniciar(alActualizar, alFinalizar) {

    if (this.intervalo !== null) {
      return;
    }

    let restantes = this.segundos;
    let inicio = this;

    alActualizar(restantes);

    this.intervalo = setInterval(function () {

      restantes = restantes - 1;

      if (restantes === 0) {

        inicio.detener();
        alFinalizar();

      } else {

        alActualizar(restantes);

      }

    }, 1000);

  }

  /**
   * F: Detener la cuenta regresiva.
   * E: Ninguna.
   * S: No retorna valores.
   * R: Debe existir un intervalo activo para cancelarlo.
   */
  detener() {

    if (this.intervalo !== null) {

      clearInterval(this.intervalo);
      this.intervalo = null;

    }

  }

}