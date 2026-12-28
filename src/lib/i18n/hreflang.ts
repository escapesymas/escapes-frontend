// Enlaces entre la versión española y la portuguesa (hreflang) para el SEO en Portugal.
// Las URL van absolutas, como el canonical de las páginas que ya lo llevaban.
export const BASE_URL = 'https://escapesymas.com';

/** `alternates.languages` de una página con versión en español y en portugués de Portugal. */
export function idiomasAlternos(rutaEs: string, rutaPt: string) {
  return {
    'es-ES': `${BASE_URL}${rutaEs}`,
    'pt-PT': `${BASE_URL}${rutaPt}`,
    'x-default': `${BASE_URL}${rutaEs}`,
  };
}
