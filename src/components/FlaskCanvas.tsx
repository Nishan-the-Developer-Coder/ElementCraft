import React, { useEffect, useRef } from 'react';
import { ChemicalReaction } from '../data/reactionsData';

interface FlaskCanvasProps {
  totalAtoms: number;
  tempK: number;
  catalystOn: boolean;
  sparkPulseId: number;
  activeReaction: ChemicalReaction | null;
  explosionPulseId: number;
  isDark: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'bubble' | 'smoke' | 'spark' | 'crystal' | 'ember';
}

export const FlaskCanvas: React.FC<FlaskCanvasProps> = ({
  totalAtoms,
  tempK,
  catalystOn,
  sparkPulseId,
  activeReaction,
  explosionPulseId,
  isDark,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const sparkFlashRef = useRef(0);
  const shockwaveRef = useRef(0);

  // Trigger visual spark flash
  useEffect(() => {
    if (sparkPulseId > 0) {
      sparkFlashRef.current = 1.0;
      const cx = 190;
      const cy = 215;
      for (let i = 0; i < 24; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.8 + Math.random() * 4.2;
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 20,
          y: cy + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.5 + Math.random() * 2.5,
          alpha: 1,
          life: 0,
          maxLife: 24 + Math.random() * 20,
          color: '#FEF08A',
          kind: 'spark',
        });
      }
    }
  }, [sparkPulseId]);

  // Trigger dramatic safe lab explosion burst
  useEffect(() => {
    if (explosionPulseId > 0) {
      shockwaveRef.current = 1.0;
      const cx = 190;
      const cy = 210;
      const palette = ['#EF4444', '#F97316', '#FACC15', '#FFFFFF', '#F472B6'];
      for (let i = 0; i < 65; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 6.5;
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 16,
          y: cy + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          r: 2.5 + Math.random() * 5,
          alpha: 1,
          life: 0,
          maxLife: 45 + Math.random() * 35,
          color: palette[i % palette.length],
          kind: i % 3 === 0 ? 'smoke' : 'spark',
        });
      }
    }
  }, [explosionPulseId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let tick = 0;

    const W = 380;
    const H = 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawFlaskPath = () => {
      ctx.beginPath();
      // Neck top-left
      ctx.moveTo(156, 52);
      ctx.lineTo(156, 118);
      // Left sloped body
      ctx.lineTo(94, 242);
      ctx.quadraticCurveTo(86, 260, 108, 264);
      // Flat bottom
      ctx.lineTo(272, 264);
      ctx.quadraticCurveTo(294, 260, 286, 242);
      // Right sloped body
      ctx.lineTo(224, 118);
      ctx.lineTo(224, 52);
      ctx.closePath();
    };

    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, W, H);

      const fillRatio = totalAtoms === 0 ? 0 : Math.min(0.72, 0.22 + totalAtoms * 0.045);
      const liquidColor = activeReaction
        ? activeReaction.liquidColor
        : totalAtoms > 0
          ? '#60A5FA'
          : 'transparent';
      const particleColor = activeReaction ? activeReaction.particleColor : '#BAE6FD';
      const effect = activeReaction?.effect || (tempK > 450 && totalAtoms > 0 ? 'bubbles' : null);

      // 1. Subtle lab bench platform
      ctx.fillStyle = isDark ? '#1E293B' : '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(58, 316, 264, 10, 5);
      ctx.fill();

      // 2. Tripod stand + wire gauze
      ctx.strokeStyle = isDark ? '#475569' : '#64748B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(118, 268);
      ctx.lineTo(262, 268);
      ctx.moveTo(128, 268);
      ctx.lineTo(114, 316);
      ctx.moveTo(252, 268);
      ctx.lineTo(266, 316);
      ctx.stroke();

      // 3. Bunsen Burner Assembly
      ctx.fillStyle = isDark ? '#334155' : '#475569';
      ctx.beginPath();
      ctx.roundRect(178, 294, 24, 22, 3);
      ctx.fill();
      ctx.fillStyle = isDark ? '#475569' : '#334155';
      ctx.beginPath();
      ctx.roundRect(162, 310, 56, 8, 4);
      ctx.fill();

      // Animated Bunsen Flame when burner temp > 330 K
      if (tempK > 330) {
        const intensity = Math.min(1, (tempK - 330) / 2200);
        const flameH = 14 + intensity * 26 + Math.sin(tick * 0.35) * 2.5;
        const flameW = 10 + intensity * 10;

        // Outer flame
        const outerGrad = ctx.createRadialGradient(190, 292, 2, 190, 292 - flameH * 0.45, flameH);
        if (tempK >= 1000) {
          outerGrad.addColorStop(0, 'rgba(56, 189, 248, 0.95)');
          outerGrad.addColorStop(0.55, 'rgba(37, 99, 235, 0.7)');
          outerGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        } else {
          outerGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          outerGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.75)');
          outerGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        }
        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.moveTo(190 - flameW, 294);
        ctx.quadraticCurveTo(190, 294 - flameH * 1.3, 190 + flameW, 294);
        ctx.closePath();
        ctx.fill();

        // Inner bright cone
        ctx.fillStyle = tempK >= 1000 ? 'rgba(224, 242, 254, 0.92)' : 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(190 - flameW * 0.42, 294);
        ctx.quadraticCurveTo(190, 294 - flameH * 0.65, 190 + flameW * 0.42, 294);
        ctx.closePath();
        ctx.fill();
      }

      // 4. Exothermic Halo Glow behind flask
      if (activeReaction?.isExothermic && (effect === 'glow' || effect === 'explosion' || effect === 'spark-flash')) {
        const pulse = 0.22 + Math.sin(tick * 0.1) * 0.08;
        const glowGrad = ctx.createRadialGradient(190, 200, 16, 190, 200, 125);
        glowGrad.addColorStop(0, activeReaction.isExplosive ? `rgba(239,68,68,${pulse + 0.15})` : `rgba(250,204,21,${pulse})`);
        glowGrad.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(190, 200, 125, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Clipped Interior of Erlenmeyer Flask
      ctx.save();
      drawFlaskPath();
      ctx.clip();

      // Subtle glass interior tint
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.65)';
      ctx.fillRect(75, 45, 230, 225);

      // Liquid Body
      if (fillRatio > 0) {
        const liquidTop = 264 - fillRatio * 145;
        ctx.fillStyle = liquidColor;
        ctx.globalAlpha = activeReaction?.productState === 'Gas' ? 0.35 : 0.78;
        ctx.beginPath();
        ctx.moveTo(80, liquidTop);
        // Gentle liquid wave surface
        for (let x = 80; x <= 300; x += 10) {
          const amp = tempK > 500 || effect === 'bubbles' ? 3.2 : 1.4;
          const waveY = liquidTop + Math.sin(x * 0.06 + tick * 0.1) * amp;
          ctx.lineTo(x, waveY);
        }
        ctx.lineTo(300, 270);
        ctx.lineTo(80, 270);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        // Meniscus highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(95, liquidTop);
        ctx.lineTo(285, liquidTop);
        ctx.stroke();

        // Precipitate crystalline sediment layer at flask bottom
        if (effect === 'precipitate') {
          ctx.fillStyle = particleColor;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(96, 264);
          ctx.quadraticCurveTo(190, 244, 284, 264);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // Catalyst metallic mesh strip inside flask neck when enabled
      if (catalystOn) {
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(190, 52);
        ctx.lineTo(190, 154);
        ctx.stroke();

        ctx.fillStyle = '#E2E8F0';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(181, 148, 18, 14, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Spark electric arc inside flask
      if (sparkFlashRef.current > 0.02) {
        ctx.strokeStyle = `rgba(254, 240, 138, ${sparkFlashRef.current})`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(175, 115);
        ctx.lineTo(196, 152);
        ctx.lineTo(182, 178);
        ctx.lineTo(202, 212);
        ctx.stroke();
        sparkFlashRef.current *= 0.86;
      }

      // Spawn continuous ambient reaction particles
      if (!prefersReduced && totalAtoms > 0 && particlesRef.current.length < 110) {
        if (effect === 'bubbles' || (tempK > 480 && tick % 4 === 0)) {
          if (tick % 3 === 0) {
            particlesRef.current.push({
              x: 130 + Math.random() * 120,
              y: 256,
              vx: (Math.random() - 0.5) * 0.5,
              vy: -(1.2 + Math.random() * 1.8),
              r: 2 + Math.random() * 3.5,
              alpha: 0.85,
              life: 0,
              maxLife: 65,
              color: particleColor,
              kind: 'bubble',
            });
          }
        }
        if (effect === 'precipitate' && tick % 4 === 0) {
          particlesRef.current.push({
            x: 135 + Math.random() * 110,
            y: 185 + Math.random() * 25,
            vx: (Math.random() - 0.5) * 0.4,
            vy: 0.6 + Math.random() * 0.9,
            r: 2 + Math.random() * 2,
            alpha: 0.9,
            life: 0,
            maxLife: 70,
            color: particleColor,
            kind: 'crystal',
          });
        }
        if (effect === 'glow' && tick % 3 === 0) {
          particlesRef.current.push({
            x: 135 + Math.random() * 110,
            y: 245,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -(0.9 + Math.random() * 1.4),
            r: 2 + Math.random() * 2.5,
            alpha: 0.9,
            life: 0,
            maxLife: 55,
            color: particleColor,
            kind: 'ember',
          });
        }
      }

      // Draw interior particles (bubbles, crystals, embers)
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        if (p.kind === 'smoke') continue; // drawn outside clip so smoke rises out of flask neck
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;
        const t = p.life / p.maxLife;
        const alpha = Math.max(0, p.alpha * (1 - t));

        ctx.globalAlpha = alpha;
        if (p.kind === 'bubble') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
        }
      }

      ctx.restore();

      // 6. Spawn & Render Rising Vapor / Smoke Plumes (unclipped above neck)
      if (!prefersReduced && totalAtoms > 0 && (effect === 'smoke' || effect === 'vapor' || tempK > 1200)) {
        if (tick % 4 === 0 && particlesRef.current.length < 110) {
          particlesRef.current.push({
            x: 176 + Math.random() * 28,
            y: 78,
            vx: (Math.random() - 0.5) * 0.7,
            vy: -(0.9 + Math.random() * 1.1),
            r: 7 + Math.random() * 9,
            alpha: effect === 'smoke' ? 0.55 : 0.32,
            life: 0,
            maxLife: 75,
            color: particleColor,
            kind: 'smoke',
          });
        }
      }

      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        if (p.kind !== 'smoke') continue;
        p.x += p.vx;
        p.y += p.vy;
        p.r += 0.14;
        p.life += 1;
        const alpha = Math.max(0, p.alpha * (1 - p.life / p.maxLife));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
        }
      }

      // 7. Shockwave ring on explosive reaction
      if (shockwaveRef.current > 0.02) {
        const radius = (1 - shockwaveRef.current) * 145 + 22;
        ctx.strokeStyle = `rgba(249, 115, 22, ${shockwaveRef.current})`;
        ctx.lineWidth = 4 * shockwaveRef.current;
        ctx.beginPath();
        ctx.arc(190, 200, radius, 0, Math.PI * 2);
        ctx.stroke();
        shockwaveRef.current *= 0.92;
      }

      // 8. Glass Flask Outline, Rim & Graduation Marks
      ctx.strokeStyle = isDark ? '#94A3B8' : '#334155';
      ctx.lineWidth = 2.6;
      drawFlaskPath();
      ctx.stroke();

      // Top rim lip
      ctx.beginPath();
      ctx.roundRect(148, 46, 84, 8, 4);
      ctx.fillStyle = isDark ? '#1E293B' : '#F8FAFC';
      ctx.fill();
      ctx.stroke();

      // Graduation tick lines on glass
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.45)' : 'rgba(51,65,85,0.35)';
      ctx.lineWidth = 1.3;
      [170, 195, 220, 242].forEach((y, idx) => {
        const xEnd = 232 + idx * 10;
        ctx.beginPath();
        ctx.moveTo(xEnd - 14, y);
        ctx.lineTo(xEnd, y);
        ctx.stroke();
      });

      // Glass specular highlight streak
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(148, 146);
      ctx.lineTo(116, 232);
      ctx.stroke();

      if (!prefersReduced) {
        animId = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [totalAtoms, tempK, catalystOn, activeReaction, isDark]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', maxWidth: '380px', height: 'auto', aspectRatio: '380 / 340' }}
      className="mx-auto block select-none"
      aria-label="Virtual chemistry reaction flask simulation"
    />
  );
};
