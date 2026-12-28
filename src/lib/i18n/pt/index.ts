// Diccionario español → portugués de Portugal, repartido por zonas de la tienda.
import { comun } from './comun';
import { compra } from './compra';
import { tienda } from './tienda';
import { motos } from './motos';
import { cuenta } from './cuenta';
import { legal } from './legal';

export const PT: Record<string, string> = { ...comun, ...compra, ...tienda, ...motos, ...cuenta, ...legal };
