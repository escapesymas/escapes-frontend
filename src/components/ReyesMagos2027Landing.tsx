'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from '../lib/i18n/Link';
import { ArrowRight, Crown, Flame, Sparkles, Compass, Wrench, Gift, ChevronDown } from 'lucide-react';
import Header from './Header';
import { useIdioma } from '../lib/i18n';

const PALETTE = ['#facc15', '#fde047', '#fef08a', '#93c5fd', '#ffffff'];

interface StarSprite {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  speed: number;
  size: number;
  spriteIdx: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  len: number;
}

/**
 * Cielo estrellado nocturno con estrellas fugaces doradas en Canvas 2D.
 * Sprites pre-renderizados + delta-time + capa GPU dedicada para ir fluido en móvil.
 * Al tocar la pantalla lanza una lluvia de chispas de la Estrella de Oriente.
 */
function StarryNightCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const SPRITE_SIZE = 28;
    const sprites = PALETTE.map((color) => {
      const off = document.createElement('canvas');
      off.width = SPRITE_SIZE;
      off.height = SPRITE_SIZE;
      const octx = off.getContext('2d');
      if (octx) {
        const half = SPRITE_SIZE / 2;
        const g = octx.createRadialGradient(half, half, 0, half, half, half);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.3, color);
        g.addColorStop(0.65, color + '44');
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

    const stars: StarSprite[] = [];
    const shoots: ShootingStar[] = [];
    const bursts: Array<{ x: number; y: number; vx: number; vy: number; alpha: number; decay: number; size: number; spriteIdx: number }> = [];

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

    const count = Math.min(64, Math.max(28, Math.floor(width / 24)));
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 4,
        vy: -(3 + Math.random() * 6),
        alpha: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        speed: 1.2 + Math.random() * 2.2,
        size: 5 + Math.random() * 9,
        spriteIdx: Math.floor(Math.random() * sprites.length),
      });
    }

    const spawnShooting = () => {
      const startX = Math.random() * width * 0.75;
      const startY = Math.random() * height * 0.35;
      shoots.push({
        x: startX,
        y: startY,
        vx: 420 + Math.random() * 220,
        vy: 140 + Math.random() * 110,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.4,
        len: 120 + Math.random() * 70,
      });
    };

    const spawnBurst = (cx: number, cy: number) => {
      if (bursts.length > 180) bursts.splice(0, bursts.length - 180);
      const n = 26;
      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.25;
        const spd = 70 + Math.random() * 165;
        bursts.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          alpha: 1,
          decay: 0.85 + Math.random() * 0.6,
          size: 8 + Math.random() * 10,
          spriteIdx: i % 3,
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.closest('a, button, header')) return;
      spawnBurst(e.clientX, e.clientY);
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let lastTime = performance.now();
    let lastShoot = lastTime - 1800;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (now - lastShoot > 3400) {
        lastShoot = now;
        spawnShooting();
      }

      // Estrellas centelleantes
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        st.phase += st.speed * dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        if (st.y < -20) {
          st.y = height + 20;
          st.x = Math.random() * width;
        }
        const tw = 0.45 + 0.55 * Math.sin(st.phase);
        ctx.globalAlpha = st.alpha * tw;
        const s = st.size * (0.85 + 0.25 * tw);
        ctx.drawImage(sprites[st.spriteIdx], st.x - s / 2, st.y - s / 2, s, s);
      }

      // Estrellas fugaces
      for (let i = shoots.length - 1; i >= 0; i--) {
        const sh = shoots[i];
        sh.life += dt;
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        if (sh.life >= sh.maxLife) {
          shoots.splice(i, 1);
          continue;
        }
        const p = 1 - sh.life / sh.maxLife;
        const norm = Math.hypot(sh.vx, sh.vy) || 1;
        const tx = sh.x - (sh.vx / norm) * sh.len;
        const ty = sh.y - (sh.vy / norm) * sh.len;
        const g = ctx.createLinearGradient(tx, ty, sh.x, sh.y);
        g.addColorStop(0, 'rgba(250,204,21,0)');
        g.addColorStop(1, `rgba(254,240,138,${0.85 * p})`);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(sh.x, sh.y);
        ctx.stroke();
        ctx.drawImage(sprites[0], sh.x - 9, sh.y - 9, 18, 18);
      }

      // Chispas interactivas al tocar
      const drag = Math.pow(0.32, dt);
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.vx *= drag;
        b.vy = b.vy * drag + 90 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.alpha -= b.decay * dt;
        if (b.alpha <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, b.alpha);
        const s = b.size * (0.6 + 0.4 * b.alpha);
        ctx.drawImage(sprites[b.spriteIdx], b.x - s / 2, b.y - s / 2, s, s);
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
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

function useReyesClock(locale: 'es' | 'pt') {
  const [label, setLabel] = useState<string>(
    locale === 'pt' ? 'REIS MAGOS 2027' : 'REYES MAGOS 2027'
  );

  useEffect(() => {
    const target = new Date('2027-01-06T00:00:00+01:00').getTime();
    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setLabel(
          locale === 'pt'
            ? 'FELIZ DIA DE REIS 2027!'
            : '¡FELIZ DÍA DE REYES 2027!'
        );
        return;
      }
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff % 86_400_000) / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const pad = (n: number) => String(n).padStart(2, '0');
      setLabel(
        locale === 'pt'
          ? `CHEGADA DOS REIS · ${d}d ${pad(h)}h ${pad(m)}m`
          : `LLEGADA DE LOS REYES · ${d}d ${pad(h)}h ${pad(m)}m`
      );
    };
    update();
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
  }, [locale]);

  return label;
}

const COPY = {
  es: {
    eyebrow: 'La noche más mágica sobre dos ruedas',
    titleLine1: 'Este año los Reyes Magos',
    titleAccent: 'vienen en moto',
    lead: 'Que este 6 de enero te traigan mucha salud, rutas inolvidables y, si se portan bien, el sonido perfecto para tu moto.',
    ctaEscapes: 'Ver escapes',
    ctaCatalog: 'Explorar catálogo',
    ctaBrands: 'Marcas',
    hint: 'Toca el cielo para lanzar destellos de la Estrella de Oriente',
    scrollLabel: 'Bajar al mensaje de Reyes',
    marquee: [
      'Felices Reyes Magos 2027',
      'Gracias por acompañarnos en cada kilómetro',
      'Que nunca falten curvas ni buen sonido',
      'Escapes y Más',
    ],
    cardBadge: 'Nuestra carta a los Reyes',
    cardTitle: 'Gracias por formar parte de este viaje en 2026 y 2027',
    cardP1: 'Desde Escapes y Más queremos desearos una noche de Reyes llena de ilusión junto a los vuestros. Nosotros ya hemos pedido lo nuestro: seguir trayéndoos el mejor catálogo, compatibilidad por modelo y el trato cercano de siempre.',
    cardP2: 'Si este año toca regalar —o autoregalarse— esa pieza que llevas meses mirando, la tienda sigue abierta con envío gratis desde 200 €.',
    sign: '¡Felices Reyes, gas y salud! — El equipo de Escapes y Más',
    pillars: [
      { title: 'Escapes homologados', text: 'Encuentra los modelos compatibles exactamente con tu marca, modelo y año.' },
      { title: 'Catálogo completo', text: 'Frenos, filtros, suspensiones y recambios de las marcas líderes.' },
      { title: 'Envío gratis desde 200 €', text: 'Compra segura y atención directa desde el chat si tienes cualquier duda.' },
    ],
  },
  pt: {
    eyebrow: 'A noite mais mágica sobre duas rodas',
    titleLine1: 'Este ano os Reis Magos',
    titleAccent: 'vêm de mota',
    lead: 'Que este 6 de janeiro lhe traga muita saúde, estradas inesquecíveis e, se tudo correr bem, o som perfeito para a sua mota.',
    ctaEscapes: 'Ver escapes',
    ctaCatalog: 'Explorar catálogo',
    ctaBrands: 'Marcas',
    hint: 'Toque no céu para lançar brilhos da Estrela do Oriente',
    scrollLabel: 'Descer para a mensagem de Reis',
    marquee: [
      'Feliz Dia de Reis 2027',
      'Obrigado por nos acompanhar em cada quilómetro',
      'Que nunca faltem curvas nem bom som',
      'Escapes y Más',
    ],
    cardBadge: 'A nossa mensagem de Reis',
    cardTitle: 'Obrigado por fazer parte desta viagem em 2026 e 2027',
    cardP1: 'Da equipa da Escapes y Más desejamos uma noite de Reis cheia de alegria junto dos seus. Continuamos empenhados em trazer o melhor catálogo, compatibilidade por modelo e o atendimento próximo de sempre.',
    cardP2: 'Se este ano é altura de oferecer — ou oferecer a si próprio — aquela peça que anda a ver há meses, a loja continua aberta com envio grátis a partir de 200 €.',
    sign: 'Feliz Dia de Reis, gás e saúde! — A equipa da Escapes y Más',
    pillars: [
      { title: 'Escapes homologados', text: 'Encontre os modelos compatíveis exatamente com a marca, modelo e ano da sua mota.' },
      { title: 'Catálogo completo', text: 'Travões, filtros, suspensões e peças das marcas de referência.' },
      { title: 'Envio grátis a partir de 200 €', text: 'Compra segura e apoio direto no chat para qualquer dúvida.' },
    ],
  },
} as const;

export default function ReyesMagos2027Landing({ locale = 'es' }: { locale?: 'es' | 'pt' }) {
  const { idioma } = useIdioma();
  const activeLocale: 'es' | 'pt' = locale === 'pt' || idioma === 'pt' ? 'pt' : 'es';
  const clockLabel = useReyesClock(activeLocale);
  const c = COPY[activeLocale];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-[#070914] via-[#0b1024] to-[#09090b] text-slate-100">
      <style jsx global>{`
        @keyframes rGold {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes rRise {
          0% { opacity: 0; transform: translateY(22px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes rMarquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .reyes-shimmer {
          background: linear-gradient(120deg, #facc15 0%, #fff7c2 32%, #eab308 58%, #fbbf24 82%, #facc15 100%);
          background-size: 220% 220%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: rGold 6s ease-in-out infinite;
        }
        .reyes-rise { animation: rRise 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .reyes-d1 { animation-delay: 0.1s; }
        .reyes-d2 { animation-delay: 0.22s; }
        .reyes-d3 { animation-delay: 0.34s; }
        .reyes-marquee { animation: rMarquee 26s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .reyes-shimmer, .reyes-rise, .reyes-marquee { animation: none !important; }
        }
      `}</style>

      <StarryNightCanvas />

      {/* Cabecera estándar sin modificar ni animar el logotipo */}
      <div className="relative z-20">
        <Header />
      </div>

      {/* HERO CON ILUSTRACIÓN DE LOS REYES MAGOS EN MOTOS RALLY */}
      <section className="relative z-10 flex min-h-[calc(100dvh-92px)] items-center overflow-hidden px-4 py-14 md:px-10 md:py-20">
        {/* Imagen de fondo: Reyes Magos en motos adventure/rally por el desierto */}
        <img
          src="/reyes-magos-rally.jpg"
          alt="Silueta de los Reyes Magos cruzando las dunas del desierto en motos adventure rally bajo la Estrella de Oriente"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[72%_center] md:object-right"
        />
        {/* Velo oscuro degradado para garantizar lectura perfecta sin tapar la silueta */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070914]/92 via-[#070914]/65 to-[#070914]/15 md:via-[#070914]/45 md:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#09090b] to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1320px]">
          <div className="max-w-xl text-center md:text-left">
            <div className="reyes-rise mb-5 inline-flex items-center gap-2 rounded-full border border-yellow-400/35 bg-[#070914]/65 px-4 py-1.5 backdrop-blur-sm">
              <Crown className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" />
              <span className="font-mono text-[11px] font-bold tracking-[0.16em] text-yellow-200">
                {clockLabel}
              </span>
            </div>

            <p className="reyes-rise reyes-d1 mb-2 font-mono text-xs font-bold uppercase tracking-[0.26em] text-yellow-300/95 md:text-sm">
              {c.eyebrow}
            </p>

            <h1 className="reyes-rise reyes-d1 text-4xl font-black leading-[1.02] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)] md:text-6xl">
              {c.titleLine1}{' '}
              <span className="reyes-shimmer block">{c.titleAccent}</span>
            </h1>

            <p className="reyes-rise reyes-d2 mt-5 text-pretty text-sm leading-relaxed text-slate-200 drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)] md:text-base">
              {c.lead}
            </p>

            <div className="reyes-rise reyes-d3 mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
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
                className="inline-flex items-center gap-2 rounded-md border border-slate-500/70 bg-[#070914]/55 px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm transition-all hover:border-yellow-400/70 hover:bg-yellow-400/15"
              >
                <Wrench className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                {c.ctaCatalog}
              </Link>
              <Link
                href="/marcas"
                className="inline-flex items-center gap-2 rounded-md border border-slate-700/80 bg-[#070914]/45 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-200 backdrop-blur-sm transition-all hover:border-slate-500 hover:text-white"
              >
                <Compass className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                {c.ctaBrands}
              </Link>
            </div>

            <p className="mt-5 font-mono text-[11px] tracking-wide text-slate-300/80">
              {c.hint}
            </p>
          </div>
        </div>

        <a
          href="#carta"
          aria-label={c.scrollLabel}
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 inline-flex items-center justify-center rounded-full border border-slate-600/70 bg-[#070914]/50 p-2 text-slate-200 backdrop-blur-sm transition-colors hover:border-yellow-400/60 hover:text-yellow-300"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </a>
      </section>

      {/* CINTA */}
      <div aria-hidden="true" className="relative z-10 overflow-hidden border-y border-yellow-400/20 bg-yellow-400/10 py-3">
        <div className="reyes-marquee flex w-max gap-10 font-mono text-xs font-bold uppercase tracking-[0.22em] text-yellow-200">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10">
              {c.marquee.map((phrase) => (
                <React.Fragment key={phrase}>
                  <span>{phrase}</span>
                  <span className="text-yellow-400">★</span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* CARTA DE REYES */}
      <section id="carta" className="relative z-10 mx-auto max-w-5xl px-4 py-16 md:py-24">
        <div className="relative overflow-hidden rounded-2xl border border-yellow-400/25 bg-gradient-to-br from-slate-900/90 via-[#0e1428]/95 to-slate-950/95 p-8 shadow-2xl md:p-12">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-yellow-300">
              <Gift className="h-3.5 w-3.5 text-yellow-400" aria-hidden="true" />
              {c.cardBadge}
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">
              {c.cardTitle}
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 md:text-base">{c.cardP1}</p>
            <p className="text-sm leading-relaxed text-slate-300 md:text-base">{c.cardP2}</p>
            <p className="pt-2 font-mono text-xs font-bold uppercase tracking-widest text-yellow-300">
              {c.sign}
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[Flame, Wrench, Sparkles].map((Icon, i) => {
            const p = c.pillars[i];
            return (
              <div
                key={p.title}
                className="group relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-yellow-400/40"
              >
                <div className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-yellow-400 to-amber-500 transition-transform duration-300 group-hover:scale-x-100" />
                <Icon className="mb-3 h-5 w-5 text-yellow-400" aria-hidden="true" />
                <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">{p.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{p.text}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
