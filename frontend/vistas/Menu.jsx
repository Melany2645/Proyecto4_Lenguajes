/**
 * Menú principal del cliente con tres opciones: crear partida,
 * unirse a una partida y ver ranking.
 *
 */
export default function Menu({ onElegir }) {
  const opciones = [
    {
      vista: "crear",
      icono: "♣️",
      titulo: "Crear partida",
      texto: "Configura una partida y espera a tus rivales.",
    },
    {
      vista: "unirse",
      icono: "♠️",
      titulo: "Unirse a una partida",
      texto: "Mira todas las partidas por iniciar y elige una.",
    },
    {
      vista: "ranking",
      icono: "♦️",
      titulo: "Ver ranking",
      texto: "Consulta los ganadores de partidas anteriores.",
    },
  ];
  return (
    <section>
      <h1>Menú principal</h1>
      <div className="opciones">
        {opciones.map((op) => (
          <button
            key={op.vista}
            className="opcion"
            onClick={() => onElegir(op.vista)}
          >
            <span className="icono">{op.icono}</span>
            <strong>{op.titulo}</strong>
            <span>{op.texto}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
