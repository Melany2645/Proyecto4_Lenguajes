import { useEffect, useState } from "react";

/**
 * F: Obtener el color hexadecimal de un color de la paleta.
 * E: paleta e id.
 * S: Un string hexadecimal.
 * R: Ninguna.
 */
export function colorHex(paleta, id) {
  return paleta.find((c) => c.id === id)?.hex ?? "#888888";
}

/**
 * F: Dar formato legible al tipo y la variable de una partida.
 * E: Partida.
 * S: Un string.
 * R: Ninguna.
 */
export function describirTipo({ tipo, variable }) {
  if (tipo === "TIEMPO") {
    const min = Math.floor(variable / 60);
    const seg = variable % 60;
    const texto = [min ? `${min} min` : "", seg ? `${seg} s` : ""]
      .filter(Boolean)
      .join(" ");
    return `Tiempo · ${texto}`;
  }
  return `Largo · ${variable} celdas`;
}

/**
 * F: Formatear segundos como m:ss.
 * E: Segundos.
 * S: Un string.
 * R: Ninguna.
 */
export function formatearTiempo(segundos) {
  const s = Math.max(0, Math.floor(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * F: Contar hacia atrás desde los segundos restantes según lo que indique el servidor.
 * E: SegundosRestantes y clave.
 * S: Segundos restantes actuales.
 * R: Actualiza el estado 4 veces por segundo.
 */
export function useCuentaRegresiva(segundosRestantes, clave) {
  const [limite, setLimite] = useState(null);
  const [ahora, setAhora] = useState(Date.now());

  useEffect(() => {
    setLimite(
      segundosRestantes == null ? null : Date.now() + segundosRestantes * 1000,
    );
    setAhora(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  useEffect(() => {
    const temporizador = setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(temporizador);
  }, []);

  return limite == null
    ? null
    : Math.max(0, Math.ceil((limite - ahora) / 1000));
}
