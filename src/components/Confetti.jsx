import { useEffect, useRef } from 'react';

const COLORS = ['#6366F1', '#D97706', '#10B981', '#EC4899', '#F97316', '#8B5CF6'];
const PARTICLE_COUNT = 45;

export default function Confetti({ duration = 2500 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);

    // Spawn particles in center area (max-w-2xl = 672px)
    const contentWidth = Math.min(w, 672);
    const offsetX = (w - contentWidth) / 2;

    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: offsetX + Math.random() * contentWidth,
      y: Math.random() * -h * 0.3,
      w: 4 + Math.random() * 6,
      h: 4 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      vx: (Math.random() - 0.5) * 2.5,
      vy: 2 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.15,
      shape: Math.random() > 0.5 ? 'rect' : 'circle',
    }));

    let opacity = 1;
    const fadeStart = duration - 600;
    const start = performance.now();
    let raf;

    function draw(now) {
      const elapsed = now - start;
      if (elapsed > duration) return;

      ctx.clearRect(0, 0, w, h);
      opacity = elapsed > fadeStart ? 1 - (elapsed - fadeStart) / 600 : 1;
      ctx.globalAlpha = opacity;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05;
        p.rot += p.rotSpeed;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    }

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [duration]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 60,
      }}
    />
  );
}
