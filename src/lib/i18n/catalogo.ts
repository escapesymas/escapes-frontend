'use client';

// Traducción del catálogo al portugués de Portugal (nombres, descripciones y categorías).
// El backend la hace bajo demanda: lo que aún no está traducido no llega y se muestra el original en español.
// Estos hooks solo sirven para PINTAR: no cambian datos guardados, carrito, analítica, JSON-LD ni URLs.
// En español no se pide nada al servidor.
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../constants';
import { useIdioma } from './index';

export interface ProductoTraducido {
  name: string | null;
  description: string | null;
}

/** Un «no traducido» se vuelve a preguntar pasado este tiempo: el backend puede haberlo traducido después. */
const REINTENTO_NULO_MS = 60 * 1000;
/** Mismo tope que el backend para `POST /api/i18n/nombres`. */
const LOTE_MAX = 48;
/** Ventana para juntar en una sola petición los nombres que se piden casi a la vez. */
const ESPERA_LOTE_MS = 150;

// ---------- Producto (nombre y descripción de la ficha) ----------

const productos = new Map<string, Promise<ProductoTraducido | null>>();

function pedirProducto(sku: string): Promise<ProductoTraducido | null> {
  const hit = productos.get(sku);
  if (hit) return hit;
  const value = apiRequest(`/i18n/producto/${encodeURIComponent(sku)}`)
    .then((r) => (r.ok ? (r.json() as Promise<ProductoTraducido>) : null))
    .catch(() => null);
  productos.set(sku, value);
  value.then((v) => {
    // Sin traducción todavía o con error: no se guarda, así la próxima vez se vuelve a preguntar.
    if (!v || (!v.name && !v.description)) productos.delete(sku);
  });
  return value;
}

/** Nombre y descripción en portugués de un producto (null si no hay traducción o estás en español). */
export function useProductoTraducido(sku: string | null | undefined): ProductoTraducido | null {
  const { idioma } = useIdioma();
  const [trad, setTrad] = useState<ProductoTraducido | null>(null);

  useEffect(() => {
    if (idioma !== 'pt' || !sku) { setTrad(null); return; }
    let vivo = true;
    pedirProducto(sku).then((v) => { if (vivo) setTrad(v); });
    return () => { vivo = false; };
  }, [idioma, sku]);

  return trad;
}

// ---------- Nombres de tarjetas (una petición para muchos ids) ----------

const nombres = new Map<number, { at: number; value: string | null }>();
const esperando = new Map<number, Array<(v: string | null) => void>>();
let temporizador: ReturnType<typeof setTimeout> | null = null;

function leerNombre(id: number): string | null | undefined {
  const hit = nombres.get(id);
  if (!hit) return undefined;
  if (hit.value !== null || Date.now() - hit.at >= REINTENTO_NULO_MS) return hit.value;
  return undefined;
}

async function vaciarNombres() {
  temporizador = null;
  const ids = [...esperando.keys()];
  for (let i = 0; i < ids.length; i += LOTE_MAX) {
    const lote = ids.slice(i, i + LOTE_MAX);
    const resolvers = new Map(lote.map((id) => [id, esperando.get(id) || []] as const));
    lote.forEach((id) => esperando.delete(id));
    let traducidos: Record<string, string> = {};
    try {
      const res = await apiRequest('/i18n/nombres', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: lote }),
      });
      if (res.ok) traducidos = ((await res.json()) as { nombres?: Record<string, string> }).nombres || {};
    } catch {
      // Sin conexión: se muestra el original.
    }
    for (const [id, lista] of resolvers) {
      const value = traducidos[String(id)] ?? null;
      nombres.set(id, { at: Date.now(), value });
      lista.forEach((resolve) => resolve(value));
    }
  }
}

function pedirNombre(id: number): Promise<string | null> {
  const hecho = leerNombre(id);
  if (hecho !== undefined) return Promise.resolve(hecho);
  return new Promise((resolve) => {
    const lista = esperando.get(id) || [];
    lista.push(resolve);
    esperando.set(id, lista);
    if (!temporizador) temporizador = setTimeout(vaciarNombres, ESPERA_LOTE_MS);
  });
}

/** Nombre del producto en portugués, o el original si no hay traducción (o estás en español). */
export function useNombreTraducido(id: number, original: string): string {
  const { idioma } = useIdioma();
  const [trad, setTrad] = useState<string | null>(() => (idioma === 'pt' ? leerNombre(id) ?? null : null));

  useEffect(() => {
    if (idioma !== 'pt') { setTrad(null); return; }
    let vivo = true;
    pedirNombre(id).then((v) => { if (vivo) setTrad(v); });
    return () => { vivo = false; };
  }, [idioma, id]);

  return trad ?? original;
}

// ---------- Categorías (un solo mapa compartido) ----------

let categoriasMapa: Record<string, string> | null = null;
let categoriasPeticion: Promise<Record<string, string>> | null = null;

function pedirCategorias(): Promise<Record<string, string>> {
  if (categoriasMapa) return Promise.resolve(categoriasMapa);
  if (!categoriasPeticion) {
    categoriasPeticion = apiRequest('/i18n/categorias')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { categorias?: Record<string, string> } | null) => {
        categoriasMapa = data?.categorias || {};
        return categoriasMapa;
      })
      .catch(() => {
        // Error: se olvida para volver a intentarlo en la próxima visita a la página.
        categoriasPeticion = null;
        return {};
      });
  }
  return categoriasPeticion;
}

/** Devuelve una función que traduce un nombre de categoría (en español) o lo deja como estaba. */
export function useCategoria(): (nombre: string) => string {
  const { idioma } = useIdioma();
  const [mapa, setMapa] = useState<Record<string, string> | null>(categoriasMapa);

  useEffect(() => {
    if (idioma !== 'pt') return;
    let vivo = true;
    pedirCategorias().then((m) => { if (vivo) setMapa(m); });
    return () => { vivo = false; };
  }, [idioma]);

  return useCallback(
    (nombre: string) => (idioma === 'pt' && mapa?.[nombre]) || nombre,
    [idioma, mapa],
  );
}
