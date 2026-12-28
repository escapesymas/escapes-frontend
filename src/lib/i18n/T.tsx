'use client';

// Texto traducible para las páginas que pinta el servidor (no pueden usar hooks):
// `<T texto="Escapes para {marca}" valores={{ marca }} />`. El HTML sale en español y cambia al hidratar.
import { useIdioma, type Valores } from './index';

export function T({ texto, valores }: { texto: string; valores?: Valores }) {
  const { t } = useIdioma();
  return <>{t(texto, valores)}</>;
}

// Aviso de las páginas legales: solo se ve en portugués.
export function AvisoTraduccion() {
  const { idioma } = useIdioma();
  if (idioma !== 'pt') return null;
  return (
    <p className="text-xs italic text-text-muted mb-4">
      Tradução informativa. Em caso de divergência, prevalece a versão em espanhol.
    </p>
  );
}
