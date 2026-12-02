import { useEffect, useState } from 'react';

/** Espera a que la persona deje de escribir antes de buscar. */
export function useDiferido(valor: string, ms = 300) {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setDiferido(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return diferido;
}
