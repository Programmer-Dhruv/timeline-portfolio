import { useEffect, useRef } from "react";

export default function WarpTransition({ onDone }) {
  const canvasRef = useRef();
  const rafRef    = useRef();
  const startRef  = useRef(null);
  const DURATION  = 3200; // ms — slightly longer for more drama

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext("2d");

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // ── STAR STREAKS ──
    const STAR_COUNT = 400;
    const stars = Array.from({ length: STAR_COUNT }, () => {
      const angle  = Math.random() * Math.PI * 2;
      const dist   = 0.02 + Math.random() * 0.08;
      const colorType = Math.random();
      let color;
      if (colorType < 0.35) {
        color = `hsl(${190 + Math.random()*30}, 100%, ${70+Math.random()*30}%)`; // Cyan
      } else if (colorType < 0.6) {
        color = `hsl(${270 + Math.random()*40}, 90%, ${65+Math.random()*25}%)`; // Purple/Magenta
      } else if (colorType < 0.8) {
        color = `hsl(${330 + Math.random()*30}, 100%, ${70+Math.random()*25}%)`; // Hot pink
      } else {
        color = `hsl(${40 + Math.random()*20}, 100%, ${75+Math.random()*25}%)`; // Gold
      }
      return {
        angle, dist,
        speed:  0.003 + Math.random() * 0.014,
        width:  0.3   + Math.random() * 1.8,
        color,
        trail:  0.04  + Math.random() * 0.1,
      };
    });

    // ── TUNNEL RINGS ──
    const RING_COUNT = 24;
    const rings = Array.from({ length: RING_COUNT }, (_, i) => ({
      z:     i / RING_COUNT,
      speed: 0.007 + i * 0.001,
      hue:   [195, 280, 340, 45][i % 4], // cyan, purple, pink, gold
    }));

    // ── ENERGY PARTICLES ──
    const ENERGY_COUNT = 60;
    const energyParticles = Array.from({ length: ENERGY_COUNT }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 0.1 + Math.random() * 0.5,
      speed: 0.002 + Math.random() * 0.008,
      size: 1 + Math.random() * 3,
      hue: Math.random() < 0.5 ? 195 : 280,
      orbit: 0.02 + Math.random() * 0.04,
    }));

    const animate = (ts) => {
      if (!startRef.current) startRef.current = ts;
      const elapsed  = ts - startRef.current;
      const progress = Math.min(elapsed / DURATION, 1);

      const ease = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const W  = canvas.width;
      const H  = canvas.height;
      const cx = W / 2;
      const cy = H / 2;

      // ── CLEAR with motion blur trail ──
      ctx.fillStyle = `rgba(4,2,12,${0.1 + ease * 0.12})`;
      ctx.fillRect(0, 0, W, H);

      // ── TUNNEL RINGS ──
      rings.forEach((ring) => {
        ring.z += ring.speed * (0.5 + ease * 3);
        if (ring.z > 1) ring.z -= 1;

        const perspective = 1 / (1.001 - ring.z);
        const r = perspective * (30 + ease * 100);
        if (r > Math.max(W, H) * 1.5) return;

        const alpha = Math.min(ring.z * 0.7, 0.4) * (1 - progress * 0.3);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(${ring.hue}, 100%, 65%, ${alpha})`;
        ctx.lineWidth   = 0.6 + ring.z * 2.5;
        ctx.stroke();
      });

      // ── ENERGY PARTICLES (spiral in) ──
      energyParticles.forEach(p => {
        p.angle += p.orbit * (1 + ease * 4);
        p.dist = Math.max(0.01, p.dist - p.speed * ease * 2);
        if (p.dist < 0.02) {
          p.dist = 0.3 + Math.random() * 0.4;
          p.angle = Math.random() * Math.PI * 2;
        }

        const px = cx + Math.cos(p.angle) * p.dist * W * 0.6;
        const py = cy + Math.sin(p.angle) * p.dist * H * 0.6;
        const pAlpha = (1 - p.dist) * 0.6 * (0.5 + ease * 0.5);

        ctx.beginPath();
        ctx.arc(px, py, p.size * (0.5 + ease), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 70%, ${pAlpha})`;
        ctx.fill();
      });

      // ── STAR STREAKS ──
      stars.forEach(star => {
        star.dist += star.speed * (0.3 + ease * 5);
        if (star.dist > 0.85) star.dist = 0.02 + Math.random() * 0.04;

        const x1 = cx + Math.cos(star.angle) * star.dist         * W * 0.55;
        const y1 = cy + Math.sin(star.angle) * star.dist         * H * 0.55;
        const x2 = cx + Math.cos(star.angle) * (star.dist + star.trail * (1 + ease * 4)) * W * 0.55;
        const y2 = cy + Math.sin(star.angle) * (star.dist + star.trail * (1 + ease * 4)) * H * 0.55;

        const alpha = Math.min(star.dist * 2, 1) * (0.4 + ease * 0.6);
        const grad  = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, star.color.replace("hsl", "hsla").replace(")", `, ${alpha})`));
        grad.addColorStop(1, star.color.replace("hsl", "hsla").replace(")", ", 0)"));

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = grad;
        ctx.lineWidth   = star.width * (0.5 + ease * 2);
        ctx.stroke();
      });

      // ── CENTER GLOW (multi-layered) ──
      const glowR  = 80 + ease * 220;
      const glowAlpha = 0.08 + ease * 0.2;

      // Inner cyan core
      const glow1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR * 0.4);
      glow1.addColorStop(0, `rgba(0,220,255,${glowAlpha * 2})`);
      glow1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, W, H);

      // Purple mid
      const glow2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR * 0.7);
      glow2.addColorStop(0, `rgba(160,0,255,${glowAlpha * 1.2})`);
      glow2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);

      // Outer warm
      const glow3 = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
      glow3.addColorStop(0, `rgba(255,100,50,${glowAlpha * 0.8})`);
      glow3.addColorStop(0.4, `rgba(255,0,100,${glowAlpha * 0.5})`);
      glow3.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow3;
      ctx.fillRect(0, 0, W, H);

      // ── CHROMATIC VIGNETTE ──
      const vig = ctx.createRadialGradient(cx, cy, W * 0.15, cx, cy, W * 0.8);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, `rgba(0,0,10,${0.45 + ease * 0.45})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      // ── RGB SPLIT on edges at peak ──
      if (ease > 0.35) {
        const splitAmt = (ease - 0.35) * 16;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.05;
        ctx.drawImage(canvas, -splitAmt, 0);
        ctx.drawImage(canvas,  splitAmt, 0);
        ctx.restore();
      }

      // ── WHITE FLASH at end ──
      if (progress > 0.8) {
        const flashP = (progress - 0.8) / 0.2;
        const flashEase = flashP * flashP * flashP;
        // Cyan tint first, then white
        ctx.fillStyle = `rgba(0,220,255,${flashEase * 0.3})`;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = `rgba(255,255,255,${flashEase})`;
        ctx.fillRect(0, 0, W, H);
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        onDone();
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed", inset: 0,
        width: "100vw", height: "100vh",
        zIndex: 100,
        background: "#000",
      }}
    />
  );
}