// Diccionario español → portugués de Portugal, repartido por zonas de la tienda.
import { comun } from './comun';
import { compra } from './compra';

export const PT: Record<string, string> = { ...comun, ...compra };
