import { useEffect, useRef } from "react";

export default function TimeWarp({ onDone }) {
  const canvasRef = useRef();
  const rafRef    = useRef();
  const startRef  = useRef(null);
  const DURATION  = 2200;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext("2d");

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // ── AMBER STAR STREAKS ──
    const STAR_COUNT = 350;
    const stars = Array.from({ length: STAR_COUNT }, () => {
      const angle = Math.random() * Math.PI * 2;
      const dist  = 0.02 + Math.random() * 0.08;
      const ct    = Math.random();
      let color;
      if (ct < 0.35)      color = `hsl(${30 + Math.random()*20}, 100%, ${70+Math.random()*25}%)`;  // Gold
      else if (ct < 0.6)  color = `hsl(${15 + Math.random()*15}, 95%, ${60+Math.random()*30}%)`;   // Amber
      else if (ct < 0.8)  color = `hsl(${5 + Math.random()*10}, 100%, ${65+Math.random()*25}%)`;   // Orange-red
      else                color = `hsl(${40 + Math.random()*15}, 90%, ${80+Math.random()*20}%)`;    // Warm white
      return {
        angle, dist,
        speed: 0.003 + Math.random() * 0.014,
        width: 0.3 + Math.random() * 1.8,
        color,
        trail: 0.04 + Math.random() * 0.1,
      };
    });

    // ── TUNNEL RINGS ──
    const RING_COUNT = 20;
    const rings = Array.from({ length: RING_COUNT }, (_, i) => ({
      z:     i / RING_COUNT,
      speed: 0.007 + i * 0.001,
      hue:   [35, 25, 15, 45][i % 4],
    }));

    // ── EMBER PARTICLES ──
    const EMBER_COUNT = 50;
    const embers = Array.from({ length: EMBER_COUNT }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 0.1 + Math.random() * 0.5,
      speed: 0.002 + Math.random() * 0.008,
      size: 1 + Math.random() * 3,
      hue: 25 + Math.random() * 25,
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

      // ── CLEAR with warm motion blur ──
      ctx.fillStyle = `rgba(10,5,0,${0.12 + ease * 0.1})`;
      ctx.fillRect(0, 0, W, H);

      // ── TUNNEL RINGS ──
      rings.forEach(ring => {
        ring.z += ring.speed * (0.5 + ease * 3);
        if (ring.z > 1) ring.z -= 1;
        const perspective = 1 / (1.001 - ring.z);
        const r = perspective * (30 + ease * 100);
        if (r > Math.max(W, H) * 1.5) return;
        const alpha = Math.min(ring.z * 0.7, 0.35) * (1 - progress * 0.3);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(${ring.hue}, 90%, 55%, ${alpha})`;
        ctx.lineWidth   = 0.6 + ring.z * 2.5;
        ctx.stroke();
      });

      // ── EMBER PARTICLES ──
      embers.forEach(p => {
        p.angle += p.orbit * (1 + ease * 4);
        p.dist = Math.max(0.01, p.dist - p.speed * ease * 2);
        if (p.dist < 0.02) {
          p.dist  = 0.3 + Math.random() * 0.4;
          p.angle = Math.random() * Math.PI * 2;
        }
        const px = cx + Math.cos(p.angle) * p.dist * W * 0.6;
        const py = cy + Math.sin(p.angle) * p.dist * H * 0.6;
        const pAlpha = (1 - p.dist) * 0.6 * (0.5 + ease * 0.5);
        ctx.beginPath();
        ctx.arc(px, py, p.size * (0.5 + ease), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 65%, ${pAlpha})`;
        ctx.fill();
      });

      // ── STAR STREAKS ──
      stars.forEach(star => {
        star.dist += star.speed * (0.3 + ease * 5);
        if (star.dist > 0.85) star.dist = 0.02 + Math.random() * 0.04;
        const x1 = cx + Math.cos(star.angle) * star.dist * W * 0.55;
        const y1 = cy + Math.sin(star.angle) * star.dist * H * 0.55;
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

      // ── CENTER GLOW — warm amber ──
      const glowR     = 80 + ease * 200;
      const glowAlpha = 0.08 + ease * 0.2;

      const g1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR * 0.4);
      g1.addColorStop(0, `rgba(255,180,60,${glowAlpha * 2})`);
      g1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);

      const g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR * 0.7);
      g2.addColorStop(0, `rgba(255,120,20,${glowAlpha * 1.2})`);
      g2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);

      const g3 = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
      g3.addColorStop(0, `rgba(200,60,10,${glowAlpha * 0.8})`);
      g3.addColorStop(0.4, `rgba(150,40,0,${glowAlpha * 0.5})`);
      g3.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g3;
      ctx.fillRect(0, 0, W, H);

      // ── VIGNETTE ──
      const vig = ctx.createRadialGradient(cx, cy, W * 0.15, cx, cy, W * 0.8);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, `rgba(5,2,0,${0.45 + ease * 0.45})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      // ── ERA TEXT — fades in at middle ──
      if (progress > 0.2 && progress < 0.85) {
        const textAlpha = Math.min((progress - 0.2) * 3, 1) * (1 - Math.max(0, (progress - 0.7) / 0.15));
        ctx.save();
        ctx.globalAlpha = textAlpha * 0.7;
        ctx.font = `300 ${Math.min(W * 0.03, 24)}px 'Space Grotesk', monospace`;
        ctx.fillStyle = "rgba(255,200,120,0.9)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(255,150,50,0.5)";
        ctx.shadowBlur = 20;
        ctx.fillText("ENTERING ERA: PAST", cx, cy - 20);
        ctx.font = `200 ${Math.min(W * 0.015, 13)}px 'Space Grotesk', monospace`;
        ctx.fillStyle = "rgba(255,180,100,0.6)";
        ctx.fillText("2019 — The Beginning", cx, cy + 15);
        ctx.restore();
      }

      // ── AMBER FLASH at end ──
      if (progress > 0.78) {
        const flashP = (progress - 0.78) / 0.22;
        const flashEase = flashP * flashP * flashP;
        ctx.fillStyle = `rgba(255,160,40,${flashEase * 0.25})`;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = `rgba(10,5,0,${flashEase})`;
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
        background: "#0a0500",
      }}
    />
  );
}
