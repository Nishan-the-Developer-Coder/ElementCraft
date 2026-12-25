import React, { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ElementData, getCategoryStyles } from '../data/elementsData';

interface BohrModelProps {
  element: ElementData;
}

const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

export const BohrModel: React.FC<BohrModelProps> = ({ element }) => {
  const [playing, setPlaying] = useState(true);
  const styles = getCategoryStyles(element.category);

  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const nucleusRadius = 22;
  const maxRadius = 122;
  const shellCount = element.shells.length;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center w-full max-w-[290px] aspect-square rounded-3xl bg-[#F1F5F9] dark:bg-[#0D131F] border border-[#DCE3EE] dark:border-[#263247] p-3">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={`Bohr atomic model for ${element.name} showing ${shellCount} electron shells: ${element.shells.join(', ')}`}
        >
          {/* Concentric shell rings and orbiting electrons */}
          {element.shells.map((electronCount, shellIdx) => {
            const r =
              shellCount === 1
                ? 76
                : nucleusRadius + 18 + ((maxRadius - nucleusRadius - 18) / Math.max(shellCount - 1, 1)) * shellIdx;
            const duration = 6 + shellIdx * 4.5;
            const reverse = shellIdx % 2 === 1;

            return (
              <g key={shellIdx}>
                {/* Orbit Path */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  className="text-slate-400/55 dark:text-slate-500/45"
                />

                {/* Orbiting Electron Group */}
                <g
                  className={`bohr-ring-animated ${playing ? '' : 'bohr-ring-paused'}`}
                  style={{
                    transformOrigin: `${cx}px ${cy}px`,
                    animationDirection: reverse ? 'reverse' : 'normal',
                    ['--orbit-duration' as string]: `${duration}s`,
                  }}
                >
                  {Array.from({ length: electronCount }).map((_, eIdx) => {
                    const angle = (eIdx / electronCount) * Math.PI * 2 - Math.PI / 2;
                    const ex = cx + r * Math.cos(angle);
                    const ey = cy + r * Math.sin(angle);
                    return (
                      <circle
                        key={eIdx}
                        cx={ex}
                        cy={ey}
                        r={electronCount > 24 ? 3 : 3.8}
                        fill={shellIdx === shellCount - 1 ? '#2563EB' : '#0EA5E9'}
                        className="dark:fill-sky-400"
                      />
                    );
                  })}
                </g>
              </g>
            );
          })}

          {/* Atomic Nucleus */}
          <circle
            cx={cx}
            cy={cy}
            r={nucleusRadius}
            style={{ fill: styles.bg, stroke: styles.border }}
            strokeWidth="2"
          />
          <text
            x={cx}
            y={cy - 1}
            textAnchor="middle"
            dominantBaseline="central"
            style={{ fill: styles.fg }}
            className="font-bold text-sm select-none"
          >
            {element.symbol}
          </text>
          <text
            x={cx}
            y={cy + 12}
            textAnchor="middle"
            dominantBaseline="central"
            style={{ fill: styles.fg }}
            className="font-mono text-[9px] opacity-80 select-none"
          >
            {element.number}p⁺
          </text>
        </svg>

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium bg-white/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          aria-label={playing ? 'Pause electron orbits' : 'Play electron orbits'}
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{playing ? 'Pause' : 'Orbit'}</span>
        </button>
      </div>

      {/* Clean Shell Occupancy Breakdown */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
        {element.shells.map((count, idx) => (
          <span key={idx}>
            <strong className="text-slate-900 dark:text-slate-200">{SHELL_NAMES[idx]}</strong>:{count}
          </span>
        ))}
      </div>
    </div>
  );
};
