/**
 * Controla la cuenta regresiva de una partida.
 */
export class InicioPartida {

  /**
   * F: Crear el controlador de inicio.
   * E: Configuracion.
   * S: Instancia de InicioPartida.
   * R: La configuracion debe contener los segundos.
   */
  constructor(config) {

    this.segundos = config.juego.cuentaRegresivaSegundos;
    this.intervalo = null;
  }

  /**
   * F: Ejecutar la cuenta regresiva.
   * E: Funcion de actualizacion y funcion de finalizacion.
   * S: Ninguna.
   * R: No debe existir otra cuenta regresiva activa.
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
   * S: Ninguna.
   * R: Ninguna.
   */
  detener() {

    if (this.intervalo !== null) {

      clearInterval(this.intervalo);
      this.intervalo = null;

    }
  }
}