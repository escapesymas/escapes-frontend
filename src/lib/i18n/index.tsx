'use client';

// Idioma de la tienda (español o portugués de Portugal). La clave de cada texto es el propio texto en español:
// en el código se escribe `t('Añadir al carrito')`, y lo que no esté en el diccionario sale en español.
// El servidor pinta siempre en español (así la caché y el SEO no cambian); el idioma del visitante se aplica
// al hidratar: la elección guardada o, si no hay, el idioma del dispositivo.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { PT } from './pt';

export type Idioma = 'es' | 'pt';
export type Valores = Record<string, string | number>;

const CLAVE = 'idioma';

const rellenar = (texto: string, valores?: Valores, traduceValor: (v: string) => string = (v) => v) =>
  valores ? texto.replace(/\{(\w+)\}/g, (hueco, k) => (k in valores ? traduceValor(String(valores[k])) : hueco)) : texto;

export function traducir(idioma: Idioma, texto: string, valores?: Valores): string {
  if (idioma !== 'pt') return rellenar(texto, valores);
  // Un valor que sea a su vez un texto del diccionario (p. ej. el plazo de entrega) también se traduce.
  return rellenar(PT[texto] ?? texto, valores, (v) => PT[v] ?? v);
}

interface IdiomaContexto {
  idioma: Idioma;
  setIdioma: (i: Idioma) => void;
  t: (texto: string, valores?: Valores) => string;
}

const Contexto = createContext<IdiomaContexto>({ idioma: 'es', setIdioma: () => {}, t: (texto, valores) => rellenar(texto, valores) });

export function IdiomaProvider({ children }: { children: ReactNode }) {
  const [idioma, setEstado] = useState<Idioma>('es');

  useEffect(() => {
    let guardado: string | null = null;
    try { guardado = localStorage.getItem(CLAVE); } catch { /* sin almacenamiento: manda el dispositivo */ }
    if (guardado === 'es' || guardado === 'pt') setEstado(guardado);
    else if (/^pt\b/i.test(navigator.language || '')) setEstado('pt');
  }, []);

  useEffect(() => {
    document.documentElement.lang = idioma === 'pt' ? 'pt-PT' : 'es';
  }, [idioma]);

  const setIdioma = useCallback((i: Idioma) => {
    setEstado(i);
    try { localStorage.setItem(CLAVE, i); } catch { /* la elección dura hasta recargar */ }
  }, []);

  const t = useCallback((texto: string, valores?: Valores) => traducir(idioma, texto, valores), [idioma]);

  return <Contexto.Provider value={{ idioma, setIdioma, t }}>{children}</Contexto.Provider>;
}

export const useIdioma = () => useContext(Contexto);
export const useT = () => useContext(Contexto).t;
