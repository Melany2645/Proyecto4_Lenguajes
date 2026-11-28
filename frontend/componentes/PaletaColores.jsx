/**
 * Paleta de colores para elegir el color de la serpiente.
 * Los colores que ya fueran elegidos por otros jugadores aparecen bloqueados.
 *
 */
export default function PaletaColores({
  paleta,
  ocupados = [],
  seleccionado,
  onSeleccionar,
}) {
  return (
    <div
      className="paleta"
      role="radiogroup"
      aria-label="Color de la serpiente"
    >
      {paleta.map((color) => {
        const bloqueado = ocupados.includes(color.id);
        const activo = seleccionado === color.id;
        return (
          <button
            key={color.id}
            type="button"
            role="radio"
            aria-checked={activo}
            aria-label={bloqueado ? `${color.nombre} (ocupado)` : color.nombre}
            title={bloqueado ? `${color.nombre} - ya elegido` : color.nombre}
            disabled={bloqueado}
            className={`muestra${activo ? " activa" : ""}${bloqueado ? " bloqueada" : ""}`}
            style={{ background: color.hex }}
            onClick={() => onSeleccionar(color.id)}
          >
            {bloqueado ? "✕" : activo ? "✓" : ""}
          </button>
        );
      })}
    </div>
  );
}
