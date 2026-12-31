'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from '../lib/i18n/Link';
import { ArrowRight, Flame, Sparkles, Compass, ShieldCheck, Heart, Wrench, ChevronDown } from 'lucide-react';
import Header from './Header';
import { useIdioma } from '../lib/i18n';

const PALETTE = ['#facc15', '#eab308', '#fde047', '#fef08a', '#fb923c', '#ffffff'];

interface SpriteSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  spriteIdx: number;
  gravity: number;
}

/**
 * Fondo animado de fuegos artificiales y chispas doradas en Canvas 2D.
 * Optimizado con sprites pre-renderizados, delta-time y capa GPU dedicada
 * para ir fluido incluso en móvil y pantallas de alta densidad.
 */
function FireworksCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // Pre-renderizar un sprite circular con halo suave por cada color (una sola vez)
    const SPRITE_SIZE = 32;
    const sprites = PALETTE.map((color) => {
      const off = document.createElement('canvas');
      off.width = SPRITE_SIZE;
      off.height = SPRITE_SIZE;
      const octx = off.getContext('2d');
      if (octx) {
        const half = SPRITE_SIZE / 2;
        const g = octx.createRadialGradient(half, half, 0, half, half, half);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.28, color);
        g.addColorStop(0.65, color + '55');
        g.addColorStop(1, color + '00');
        octx.fillStyle = g;
        octx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
      }
      return off;
    });

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);

    const sparks: SpriteSpark[] = [];
    const embers: SpriteSpark[] = [];
    const MAX_SPARKS = 260;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Brasas doradas flotando continuamente hacia arriba
    const initEmbers = () => {
      embers.length = 0;
      const count = Math.min(36, Math.max(16, Math.floor(width / 42)));
      for (let i = 0; i < count; i++) {
        embers.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 18,
          vy: -(16 + Math.random() * 28),
          alpha: 0.2 + Math.random() * 0.5,
          decay: 0,
          size: 6 + Math.random() * 8,
          spriteIdx: Math.floor(Math.random() * 3),
          gravity: 0,
        });
      }
    };
    initEmbers();

    const burst = (cx: number, cy: number, amount = 38) => {
      // Mantener un tope para no saturar móviles con toques rápidos
      if (sparks.length > MAX_SPARKS) {
        sparks.splice(0, sparks.length - MAX_SPARKS);
      }
      for (let i = 0; i < amount; i++) {
        const angle = (Math.PI * 2 * i) / amount + (Math.random() - 0.5) * 0.22;
        const speed = 85 + Math.random() * 210;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.68 + Math.random() * 0.55,
          size: 9 + Math.random() * 11,
          spriteIdx: Math.floor(Math.random() * sprites.length),
          gravity: 135,
        });
      }
    };

    // Primer saludo luminoso al entrar
    const initialTimers = [
      setTimeout(() => burst(width * 0.22, height * 0.26, 38), 220),
      setTimeout(() => burst(width * 0.78, height * 0.22, 40), 650),
      setTimeout(() => burst(width * 0.5, height * 0.18, 42), 1150),
    ];

    let lastTime = performance.now();
    let lastAuto = lastTime;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('a, button, header')) return;
      burst(e.clientX, e.clientY, 40);
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (now - lastAuto > 2800) {
        lastAuto = now;
        burst(width * (0.14 + Math.random() * 0.72), height * (0.14 + Math.random() * 0.34), 34);
      }

      // Dibujar brasas flotantes
      for (let i = 0; i < embers.length; i++) {
        const em = embers[i];
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        if (em.y < -20) {
          em.y = height + 20;
          em.x = Math.random() * width;
        }
        if (em.x < -20) em.x = width + 20;
        if (em.x > width + 20) em.x = -20;

        ctx.globalAlpha = em.alpha;
        const s = em.size;
        ctx.drawImage(sprites[em.spriteIdx], em.x - s / 2, em.y - s / 2, s, s);
      }

      // Dibujar chispas de fuegos artificiales
      const drag = Math.pow(0.28, dt);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.vx *= drag;
        sp.vy = sp.vy * drag + sp.gravity * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.alpha -= sp.decay * dt;

        if (sp.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = sp.alpha > 1 ? 1 : sp.alpha;
        const s = sp.size * (0.65 + 0.35 * sp.alpha);
        ctx.drawImage(sprites[sp.spriteIdx], sp.x - s / 2, sp.y - s / 2, s, s);
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      initialTimers.forEach(clearTimeout);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full will-change-transform [transform:translateZ(0)]"
    />
  );
}

/** Calcula si ya es 2027 en hora de Madrid o cuánto falta para las campanadas. */
function useNewYearClock(locale: 'es' | 'pt') {
  const [label, setLabel] = useState<string>(
    locale === 'pt' ? 'BEM-VINDO 2027!' : '¡BIENVENIDO 2027!'
  );

  useEffect(() => {
    const target = new Date('2027-01-01T00:00:00+01:00').getTime();
    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setLabel(
          locale === 'pt'
            ? 'JÁ É 2027 · FELIZ ANO NOVO!'
            : '¡YA ES 2027 · FELIZ AÑO NUEVO!'
        );
        return;
      }
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      const pad = (n: number) => String(n).padStart(2, '0');
      setLabel(
        locale === 'pt'
          ? `CONTAGEM DECRESCENTE PARA 2027 · ${pad(h)}:${pad(m)}:${pad(s)}`
          : `CUENTA ATRÁS PARA 2027 · ${pad(h)}:${pad(m)}:${pad(s)}`
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [locale]);

  return label;
}

const COPY = {
  es: {
    eyebrow: 'Feliz Año Nuevo',
    heroTitle: 'Gracias por rodar con nosotros este 2026',
    heroLeadBefore: 'A cada motero que visitó nuestra web, nos consultó por su moto, confió su pedido o simplemente vino buscando el sonido perfecto: ',
    heroLeadStrong: 'este año nuevo es también vuestro',
    ctaEscapes: 'Explorar escapes',
    ctaCatalog: 'Ver catálogo',
    ctaBrands: 'Marcas',
    hint: 'Toca cualquier punto de la pantalla para lanzar una lluvia de chispas',
    scrollLabel: 'Bajar al mensaje de agradecimiento',
    marquee: [
      'Feliz Año Nuevo 2027',
      'Gracias por vuestra confianza',
      'Por un año lleno de curvas y buen sonido',
      'Escapes y Más',
    ],
    letterBadge: 'Nuestro mensaje para ti',
    letterTitle: 'Un 2027 con más carretera, más proyectos y el mismo trato cercano',
    letterP1: 'Durante todo 2026 hemos ampliado el catálogo, afinado la búsqueda por modelo de moto y mejorado cada detalle de la tienda para que encuentres exactamente lo que encaja con tu máquina sin perder tiempo.',
    letterP2Before: 'Gracias a los que ya sois clientes, a los que nos escribisteis para resolver una duda técnica y a quienes entrasteis por primera vez desde Google o redes sociales. En ',
    letterP2After: ' seguimos a vuestro lado en cada salida y en cada cambio de pieza.',
    sign: '¡Gas y salud para todos! — El equipo de Escapes y Más',
    season: 'Temporada',
    cards: [
      {
        title: 'Miles de moteros',
        text: 'Gracias por elegir nuestras páginas por modelo y guías de compatibilidad en 2026.',
      },
      {
        title: 'Catálogo ampliado',
        text: 'Escapes, frenos, filtros de aire, suspensiones y recambios de las marcas que ya conoces.',
      },
      {
        title: 'Siempre a tu lado',
        text: 'En 2027 seguimos mejorando tiempos, stock en vivo y atención directa desde el chat.',
      },
    ],
    bottomTitle: '¿Preparando la primera salida de 2027?',
    bottomText: 'Toda la tienda sigue abierta con stock actualizado y envío gratis desde 200 €.',
    bottomCta: 'Ir a la tienda',
  },
  pt: {
    eyebrow: 'Feliz Ano Novo',
    heroTitle: 'Obrigado por rodar connosco em 2026',
    heroLeadBefore: 'A cada motociclista que visitou o nosso site, nos contactou sobre a sua mota, confiou a sua encomenda ou simplesmente veio à procura do som perfeito: ',
    heroLeadStrong: 'este ano novo também é vosso',
    ctaEscapes: 'Explorar escapes',
    ctaCatalog: 'Ver catálogo',
    ctaBrands: 'Marcas',
    hint: 'Toque em qualquer ponto do ecrã para lançar uma chuva de faíscas',
    scrollLabel: 'Descer para a mensagem de agradecimento',
    marquee: [
      'Feliz Ano Novo 2027',
      'Obrigado pela vossa confiança',
      'Por um ano cheio de curvas e bom som',
      'Escapes y Más',
    ],
    letterBadge: 'A nossa mensagem para si',
    letterTitle: 'Um 2027 com mais estrada, mais projetos e o mesmo atendimento próximo',
    letterP1: 'Durante todo o ano de 2026 alargámos o catálogo, afinámos a pesquisa por modelo de mota e melhorámos cada detalhe da loja para que encontre exatamente o que encaixa na sua máquina sem perder tempo.',
    letterP2Before: 'Obrigado a quem já é cliente, a quem nos escreveu para tirar uma dúvida técnica e a quem nos visitou pela primeira vez através do Google ou das redes sociais. Em ',
    letterP2After: ' continuamos ao seu lado em cada passeio e em cada troca de peça.',
    sign: 'Gás e saúde para todos! — A equipa da Escapes y Más',
    season: 'Época',
    cards: [
      {
        title: 'Milhares de motards',
        text: 'Obrigado por escolher as nossas páginas por modelo e guias de compatibilidade em 2026.',
      },
      {
        title: 'Catálogo ampliado',
        text: 'Escapes, travões, filtros de ar, suspensões e peças das marcas que já conhece.',
      },
      {
        title: 'Sempre ao seu lado',
        text: 'Em 2027 continuamos a melhorar prazos, stock em direto e apoio direto através do chat.',
      },
    ],
    bottomTitle: 'A preparar o primeiro passeio de 2027?',
    bottomText: 'Toda a loja continua aberta com stock atualizado e envio grátis a partir de 200 €.',
    bottomCta: 'Ir para a loja',
  },
} as const;

export default function NewYear2027Landing({ locale = 'es' }: { locale?: 'es' | 'pt' }) {
  const { idioma } = useIdioma();
  const activeLocale: 'es' | 'pt' = locale === 'pt' || idioma === 'pt' ? 'pt' : 'es';
  const clockLabel = useNewYearClock(activeLocale);
  const c = COPY[activeLocale];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#09090b] text-slate-100">
      {/* Estilos de motion graphics propios de la landing */}
      <style jsx global>{`
        @keyframes nyShimmer {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes nyRise {
          0% { opacity: 0; transform: translateY(28px) scale(0.97); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes nyFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes nyStreak {
          0% { transform: translateX(-120%) skewX(-22deg); opacity: 0; }
          18% { opacity: 0.45; }
          100% { transform: translateX(220%) skewX(-22deg); opacity: 0; }
        }
        @keyframes nyMarquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes nyPulseRing {
          0% { transform: scale(0.95); opacity: 0.55; }
          70% { transform: scale(1.18); opacity: 0; }
          100% { transform: scale(1.18); opacity: 0; }
        }
        .ny-shimmer-text {
          background: linear-gradient(120deg, #facc15 0%, #fff7c2 30%, #eab308 55%, #fb923c 80%, #facc15 100%);
          background-size: 220% 220%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: nyShimmer 6s ease-in-out infinite;
        }
        .ny-rise {
          animation: nyRise 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .ny-rise-delay-1 { animation-delay: 0.12s; }
        .ny-rise-delay-2 { animation-delay: 0.24s; }
        .ny-rise-delay-3 { animation-delay: 0.36s; }
        .ny-float {
          animation: nyFloat 5s ease-in-out infinite;
        }
        .ny-streak {
          animation: nyStreak 4.8s ease-in-out infinite;
        }
        .ny-streak-2 {
          animation: nyStreak 6.4s ease-in-out 1.8s infinite;
        }
        .ny-marquee-track {
          animation: nyMarquee 26s linear infinite;
        }
        .ny-pulse-ring {
          animation: nyPulseRing 2.6s ease-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .ny-shimmer-text,
          .ny-rise,
          .ny-float,
          .ny-streak,
          .ny-streak-2,
          .ny-marquee-track,
          .ny-pulse-ring {
            animation: none !important;
          }
        }
      `}</style>

      {/* Canvas de fuegos artificiales y brasas doradas */}
      <FireworksCanvas />

      {/* Cabecera estándar sin modificar ni animar el logotipo */}
      <div className="relative z-20">
        <Header />
      </div>

      {/* HERO PRINCIPAL */}
      <section className="relative z-10 flex min-h-[calc(100dvh-92px)] flex-col items-center justify-center overflow-hidden px-4 py-14 text-center md:py-20">
        {/* Resplandores ambientales con radial-gradient (sin filter:blur sobre el canvas) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[480px] w-[480px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.16)_0%,transparent_70%)] md:h-[680px] md:w-[680px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1/4 h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.12)_0%,transparent_70%)]"
        />

        {/* Rayas de velocidad inspiradas en competición */}
        <span
          aria-hidden="true"
          className="ny-streak pointer-events-none absolute left-0 top-[24%] h-px w-64 bg-gradient-to-r from-transparent via-yellow-300/70 to-transparent"
        />
        <span
          aria-hidden="true"
          className="ny-streak-2 pointer-events-none absolute left-0 bottom-[28%] h-px w-80 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent"
        />

        {/* Etiqueta superior con cuenta atrás / año nuevo */}
        <div className="ny-rise relative mb-6 inline-flex items-center gap-2 rounded-full border border-yellow-400/35 bg-yellow-400/10 px-4 py-1.5 backdrop-blur-sm">
          <span className="relative flex h-2 w-2">
            <span className="ny-pulse-ring absolute inline-flex h-full w-full rounded-full bg-yellow-400" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-yellow-400" />
          </span>
          <Sparkles className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" />
          <span className="font-mono text-[11px] font-bold tracking-[0.18em] text-yellow-200">
            {clockLabel}
          </span>
        </div>

        {/* Año 2027 protagonista con efecto shimmer dorado */}
        <div className="ny-rise ny-rise-delay-1 relative select-none">
          <p className="mb-2 font-mono text-xs font-bold uppercase tracking-[0.35em] text-yellow-400/90 md:text-sm">
            {c.eyebrow}
          </p>
          <h1 className="ny-shimmer-text ny-float text-[clamp(5.2rem,20vw,13rem)] font-black leading-[0.88] tracking-tighter">
            2027
          </h1>
        </div>

        {/* Mensaje de agradecimiento */}
        <div className="ny-rise ny-rise-delay-2 mx-auto mt-6 max-w-2xl space-y-3">
          <h2 className="text-balance text-2xl font-extrabold tracking-tight text-white md:text-4xl">
            {c.heroTitle}
          </h2>
          <p className="text-pretty text-sm leading-relaxed text-slate-300 md:text-base">
            {c.heroLeadBefore}<strong className="font-semibold text-yellow-300">{c.heroLeadStrong}</strong>.
          </p>
        </div>

        {/* Botones de acción principales */}
        <div className="ny-rise ny-rise-delay-3 mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/escapes"
            className="group inline-flex items-center gap-2 rounded-md bg-yellow-400 px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_28px_rgba(250,204,21,0.3)] transition-all hover:scale-[1.03] hover:bg-yellow-300"
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            {c.ctaEscapes}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <Link
            href="/universales"
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-white/5 px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm transition-all hover:border-yellow-400/60 hover:bg-yellow-400/10"
          >
            <Wrench className="h-4 w-4 text-yellow-300" aria-hidden="true" />
            {c.ctaCatalog}
          </Link>
          <Link
            href="/marcas"
            className="inline-flex items-center gap-2 rounded-md border border-slate-800 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-300 transition-all hover:border-slate-600 hover:text-white"
          >
            <Compass className="h-4 w-4 text-yellow-300" aria-hidden="true" />
            {c.ctaBrands}
          </Link>
        </div>

        <p className="mt-6 font-mono text-[11px] tracking-wide text-slate-500">
          {c.hint}
        </p>

        <a
          href="#gracias"
          aria-label={c.scrollLabel}
          className="mt-8 inline-flex items-center justify-center rounded-full border border-slate-800 p-2 text-slate-400 transition-colors hover:border-yellow-400/50 hover:text-yellow-300"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </a>
      </section>

      {/* CINTA EN MOVIMIENTO */}
      <div
        aria-hidden="true"
        className="relative z-10 overflow-hidden border-y border-yellow-400/20 bg-yellow-400/10 py-3 backdrop-blur-sm"
      >
        <div className="ny-marquee-track flex w-max gap-10 font-mono text-xs font-bold uppercase tracking-[0.22em] text-yellow-200">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10">
              {c.marquee.map((phrase) => (
                <React.Fragment key={phrase}>
                  <span>{phrase}</span>
                  <span className="text-yellow-400">✦</span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* CARTA DE AGRADECIMIENTO */}
      <section id="gracias" className="relative z-10 mx-auto max-w-5xl px-4 py-16 md:py-24">
        <div className="relative overflow-hidden rounded-2xl border border-yellow-400/25 bg-gradient-to-br from-slate-900/90 via-[#111214]/95 to-slate-950/95 p-8 shadow-2xl md:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.12)_0%,transparent_70%)]"
          />
          <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-yellow-300">
                <Heart className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                {c.letterBadge}
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">
                {c.letterTitle}
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 md:text-base">
                {c.letterP1}
              </p>
              <p className="text-sm leading-relaxed text-slate-300 md:text-base">
                {c.letterP2Before}<strong className="text-white">2027</strong>{c.letterP2After}
              </p>
              <p className="pt-2 font-mono text-xs font-bold uppercase tracking-widest text-yellow-300">
                {c.sign}
              </p>
            </div>

            <div className="shrink-0 rounded-xl border border-yellow-400/25 bg-yellow-400/5 px-6 py-5 text-center md:min-w-[200px]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-slate-400">
                {c.season}
              </p>
              <p className="mt-1 bg-gradient-to-b from-yellow-200 to-yellow-500 bg-clip-text font-mono text-4xl font-black text-transparent">
                2027
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-300">
                Escapes y Más
              </p>
            </div>
          </div>
        </div>

        {/* 3 TARJETAS DE HITOS */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[Sparkles, Wrench, ShieldCheck].map((Icon, i) => {
            const card = c.cards[i];
            return (
              <div
                key={card.title}
                className="group relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-yellow-400/40"
              >
                <div className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-yellow-400 to-amber-500 transition-transform duration-300 group-hover:scale-x-100" />
                <Icon className="mb-3 h-5 w-5 text-yellow-400" aria-hidden="true" />
                <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
                  {card.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {card.text}
                </p>
              </div>
            );
          })}
        </div>

        {/* ACCESOS DIRECTOS A LA TIENDA */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/50 px-6 py-6 text-center md:flex-row md:text-left">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-yellow-300">
              {c.bottomTitle}
            </p>
            <p className="mt-1 text-sm text-slate-300">
              {c.bottomText}
            </p>
          </div>
          <Link
            href="/universales"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-yellow-400 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-950 transition-all hover:bg-yellow-300"
          >
            {c.bottomCta}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
