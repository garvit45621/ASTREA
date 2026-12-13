import { useState, type FC } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { PaperCutSatellite } from '../common/PaperCutSatellite';
import './BreakupHero.css';

interface BreakupHeroProps {
  onEnterConsole: () => void;
}

const STAT_CARDS = [
  {
    value: '4.07',
    unit: 's',
    label: '5-Day Screening',
    tag: 'VECTORIZED SGP4',
    accentText: 'text-[#10B981]',
    borderClass: 'border-[#10B981]/30 hover:border-[#10B981]',
    badgeClass: 'text-[#10B981] bg-[#10B981]/10 border-[#10B981]/20',
  },
  {
    value: '15,856',
    unit: '',
    label: 'Active Satellites',
    tag: 'CELESTRAK GP CATALOG',
    accentText: 'text-[#38bdf8]',
    borderClass: 'border-[#38bdf8]/30 hover:border-[#38bdf8]',
    badgeClass: 'text-[#38bdf8] bg-[#38bdf8]/10 border-[#38bdf8]/20',
  },
  {
    value: '100',
    unit: 'km',
    label: 'Search Horizon',
    tag: 'CKDTREE SPATIAL INDEX',
    accentText: 'text-[#E5AC44]',
    borderClass: 'border-[#E5AC44]/30 hover:border-[#E5AC44]',
    badgeClass: 'text-[#E5AC44] bg-[#E5AC44]/10 border-[#E5AC44]/20',
  },
  {
    value: '25',
    unit: 'km',
    label: 'Warning Horizon',
    tag: 'NASA SAFETY STANDARD',
    accentText: 'text-[#E23821]',
    borderClass: 'border-[#E23821]/30 hover:border-[#E23821]',
    badgeClass: 'text-[#E23821] bg-[#E23821]/10 border-[#E23821]/20',
  },
] as const;

export const BreakupHero: FC<BreakupHeroProps> = ({ onEnterConsole }) => {
  const prefersReducedMotion = useReducedMotion();
  const [imageUnavailable, setImageUnavailable] = useState(false);

  const reveal = (step: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay: step * 0.15, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section
      aria-label="ASTREA Orbital Debris Monitor Hero"
      className="astrea-hero-surface relative w-full max-w-[100vw] min-h-[calc(100vh-5rem)] flex flex-col items-center justify-between overflow-hidden px-4 sm:px-8 pt-2 sm:pt-4 pb-8"
    >
      {/* Subtle tactical grid and faint stars matching existing dark navy palette */}
      <div aria-hidden="true" className="astrea-hero-stars absolute inset-0 pointer-events-none" />
      <div aria-hidden="true" className="astrea-hero-grid absolute inset-0 pointer-events-none" />

      {/* Hero Stage: floating astronaut behind giant ASTREA. wordmark + curved Earth horizon */}
      <div className="relative z-10 w-full max-w-6xl mx-auto flex-1 flex flex-col items-center justify-center text-center min-h-[410px] sm:min-h-[540px]">
        {/* Subtle floating satellite accent in upper right */}
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { y: [-5, 5, -5], rotate: [10, 14, 10] }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 7, repeat: Infinity, ease: 'easeInOut' }
          }
          className="astrea-hero-motion-safe hidden sm:block absolute top-6 right-8 lg:right-20 z-10 opacity-85 pointer-events-none select-none"
        >
          <PaperCutSatellite size={58} variant="detailed" />
        </motion.div>

        {/* Centered Astronaut + Earth Horizon smoothly blended (zero visible box border) */}
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { y: [-8, 8, -8] }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
          }
          className="astrea-hero-motion-safe absolute inset-x-0 -top-6 sm:-top-10 mx-auto w-[310px] h-[250px] sm:w-[680px] sm:h-[460px] md:w-[860px] md:h-[520px] pointer-events-none select-none flex items-center justify-center z-10"
        >
          {!imageUnavailable ? (
            <img
              src="/landing/astronaut-earth.jpg"
              alt="Astronaut floating above Earth horizon"
              onError={() => setImageUnavailable(true)}
              className="astrea-astronaut-mask w-full h-full object-cover object-[50%_38%] mix-blend-screen"
            />
          ) : (
            <div className="astrea-astronaut-mask w-full h-full bg-[#0B1426]" />
          )}
        </motion.div>

        {/* Subtle Earth horizon glow anchored at bottom center behind tagline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 w-[300px] sm:w-[580px] h-[110px] sm:h-[150px] z-10 overflow-hidden"
          style={{
            maskImage: 'radial-gradient(ellipse 65% 85% at 50% 100%, #000 35%, transparent 85%)',
            WebkitMaskImage: 'radial-gradient(ellipse 65% 85% at 50% 100%, #000 35%, transparent 85%)',
          }}
        >
          <div
            className="w-full h-[260px] rounded-[100%] border-t-2 border-[#38bdf8]/45"
            style={{
              background:
                'radial-gradient(ellipse at 50% 12%, rgba(56, 189, 248, 0.24) 0%, rgba(14, 30, 54, 0.55) 45%, rgba(7, 11, 22, 0) 80%)',
              boxShadow: '0 -8px 28px rgba(56, 189, 248, 0.22)',
            }}
          />
        </div>

        {/* Foreground Typography & CTA layered cleanly over the astronaut's torso/legs */}
        <div className="relative z-20 w-full min-w-0 max-w-full overflow-hidden flex flex-col items-center justify-center pt-24 sm:pt-32 px-2">
          {/* Monospace label */}
          <motion.div {...reveal(0)} className="mb-3 min-w-0 max-w-full">
            <span className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 bg-[#070B16]/90 border border-[#1B273D] rounded-xs font-mono text-[8.5px] sm:text-[11px] font-bold uppercase tracking-[0.1em] sm:tracking-[0.2em] text-[#CBD5E1] shadow-sm max-w-full text-center break-words">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E23821] shrink-0" />
              <span>ORBITAL DEBRIS MONITOR · AUTONOMOUS DEFLECTION</span>
            </span>
          </motion.div>

          {/* Giant bold ASTREA. wordmark */}
          <motion.h1
            {...reveal(1)}
            className="astrea-hero-wordmark max-w-full font-display font-extrabold text-[#F8FAFC] uppercase select-none mb-3 sm:mb-4"
          >
            ASTREA<span className="text-[#E23821]">.</span>
          </motion.h1>

          {/* Muted tagline sitting cleanly over the Earth horizon arc */}
          <motion.p
            {...reveal(2)}
            className="font-body text-sm sm:text-lg text-[#CBD5E1] tracking-wide mb-5"
          >
            Protect the infinite
          </motion.p>

          {/* Primary red CTA button */}
          <motion.div {...reveal(3)} className="flex justify-center w-full">
            <button
              type="button"
              onClick={onEnterConsole}
              className="
                min-h-[44px] px-7 py-3.5
                bg-gradient-to-r from-[#D95247] to-[#E23821] hover:from-[#E23821] hover:to-[#C82D18]
                text-[#F8FAFC] font-mono text-xs font-bold tracking-wider uppercase rounded-xs
                border border-white/20 shadow-[0_4px_16px_rgba(226,56,33,0.4)] hover:shadow-[0_6px_24px_rgba(226,56,33,0.6)]
                transition-all cursor-pointer inline-flex items-center justify-center gap-2.5
              "
            >
              <span>Enter mission control</span>
              <span aria-hidden="true" className="font-sans text-sm">↗</span>
            </button>
          </motion.div>
        </div>
      </div>

      {/* Existing 4 stat cards restyled cleanly below the hero fold */}
      <div className="relative z-20 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 w-full max-w-4xl mt-4">
        {STAT_CARDS.map((card) => (
          <div
            key={card.label}
            className={`bg-[#0B1426] border ${card.borderClass} rounded-sm p-3 sm:p-3.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-colors`}
          >
            <div className={`font-display font-extrabold text-xl sm:text-2xl ${card.accentText}`}>
              {card.value}
              {card.unit && (
                <span className="text-xs sm:text-sm font-mono text-[#94A3B8]">{card.unit}</span>
              )}
            </div>
            <div className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-[#94A3B8] mt-0.5 font-bold">
              {card.label}
            </div>
            <span
              className={`inline-block mt-1 font-mono text-[8px] px-1.5 py-0.5 rounded-xs border ${card.badgeClass}`}
            >
              {card.tag}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
