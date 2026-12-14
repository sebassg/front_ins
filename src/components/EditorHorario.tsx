import {
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form';
import { horarioDe, type SemanaForm } from '../grupos/esquemas';
import { DIAS, resumirHorario } from '../grupos/horario';

/** Lo que el editor necesita de un formulario que tenga `dias`. */
type ConDias = { dias: SemanaForm };

/**
 * «Horario semanal» (F6, pasos 3 y 4; HU36-E1, HU38-E2): una fila por día con
 * «hay clase» y su hora. «Misma hora todos los días» copia la del primer día
 * a los demás, porque escribir cinco veces «12:00» es donde se cuela el error.
 * HU36-E3: cada día dice su propio error, y sin ningún día el aviso va arriba.
 */
export function EditorHorario<T extends ConDias>({
  register,
  control,
  setValue,
  errors,
  etiqueta = 'Días de clase y hora de salida *',
}: {
  register: UseFormRegister<T>;
  control: Control<T>;
  setValue: UseFormSetValue<T>;
  errors: FieldErrors<T>;
  etiqueta?: string;
}) {
  // react-hook-form tipa las rutas por el formulario concreto; aquí todos
  // comparten `dias`, así que se trabaja sobre esa forma.
  const reg = register as unknown as UseFormRegister<ConDias>;
  const fijar = setValue as unknown as UseFormSetValue<ConDias>;
  const errores = (errors as FieldErrors<ConDias>).dias;

  const dias = useWatch({ control: control as unknown as Control<ConDias>, name: 'dias' });
  const conClase = dias.filter((d) => d.clase);
  const primera = conClase.find((d) => d.hora)?.hora;
  const completos = conClase.length > 0 && conClase.every((d) => d.hora);

  const copiar = () => {
    if (!primera) return;
    dias.forEach((d, i) => {
      if (d.clase) fijar(`dias.${i}.hora`, primera, { shouldValidate: Boolean(errores) });
    });
  };

  return (
    <fieldset className="seccion-formulario">
      <legend className="eyebrow">{etiqueta}</legend>
      {errores?.root?.message && <p className="campo__error">{errores.root.message}</p>}
      {errores?.message && <p className="campo__error">{errores.message}</p>}
      <div className="semana">
        {DIAS.map(({ dia, corto, nombre }, i) => {
          const fila = dias[i];
          const error = Array.isArray(errores) ? errores[i]?.hora?.message : undefined;
          const idError = `dia-${dia}-error`;
          return (
            <div
              key={dia}
              className={`semana__fila${fila.clase ? '' : ' semana__fila--sin-clase'}${error ? ' semana__fila--error' : ''}`}
            >
              <label className="semana__dia">
                <input type="checkbox" className="interruptor" {...reg(`dias.${i}.clase`)} />
                <span>{corto}</span>
              </label>
              {fila.clase ? (
                <input
                  type="time"
                  className="semana__hora"
                  aria-label={`Hora de salida del ${nombre}`}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? idError : undefined}
                  {...reg(`dias.${i}.hora`)}
                />
              ) : (
                <span className="semana__sin-clase">Sin clase</span>
              )}
              {error && (
                <p id={idError} className="semana__error">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {conClase.length > 1 && (
        <button type="button" className="boton boton--terciario" onClick={copiar} disabled={!primera}>
          ⧉ Misma hora todos los días{primera ? ` (${primera})` : ''}
        </button>
      )}
      {completos && (
        <p className="t-pequeno t-suave">Resumen: {resumirHorario(horarioDe(dias))}</p>
      )}
    </fieldset>
  );
}
