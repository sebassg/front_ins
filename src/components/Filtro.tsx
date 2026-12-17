/** Un filtro de listado: un `<select>` nativo con forma de chip (F8). Vacío es «todos». */
export function Filtro({
  etiqueta,
  todos,
  valor,
  opciones,
  alCambiar,
}: {
  etiqueta: string;
  todos: string;
  valor: string;
  opciones: Record<string, string>;
  alCambiar: (valor: string) => void;
}) {
  return (
    <span className={`filtro${valor ? ' filtro--activo' : ''}`}>
      <select aria-label={etiqueta} value={valor} onChange={(e) => alCambiar(e.target.value)}>
        <option value="">{todos}</option>
        {Object.entries(opciones).map(([clave, texto]) => (
          <option key={clave} value={clave}>
            {texto}
          </option>
        ))}
      </select>
    </span>
  );
}
