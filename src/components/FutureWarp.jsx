import { useEffect, useRef } from "react";

export default function FutureWarp({ onDone }) {
  const canvasRef = useRef();
  const rafRef = useRef();
  const startRef = useRef(null);
  const DURATION = 2600;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    const STARS = Array.from({ length: 400 }, () => {
      const ct = Math.random();
      let color;
      if (ct < 0.35) color = `hsl(${270 + Math.random() * 30}, 80%, ${80 + Math.random() * 20}%)`;
      else if (ct < 0.6) color = `hsl(${45 + Math.random() * 15}, 90%, ${80 + Math.random() * 20}%)`;
      else if (ct < 0.8) color = `hsl(${0}, 0%, ${90 + Math.random() * 10}%)`;
      else color = `hsl(${300 + Math.random() * 30}, 70%, ${85 + Math.random() * 15}%)`;
      return { angle: Math.random() * Math.PI * 2, dist: 0.02 + Math.random() * 0.08, speed: 0.003 + Math.random() * 0.012, width: 0.3 + Math.random() * 2, color, trail: 0.04 + Math.random() * 0.12 };
    });

    const RINGS = Array.from({ length: 24 }, (_, i) => ({ z: i / 24, speed: 0.006 + i * 0.0008, hue: [280, 45, 0, 310][i % 4], sat: [70, 80, 0, 60][i % 4], light: [80, 85, 95, 85][i % 4] }));

    const CRYSTALS = Array.from({ length: 40 }, () => ({
      angle: Math.random() * Math.PI * 2, dist: 0.05 + Math.random() * 0.5, speed: 0.001 + Math.random() * 0.006,
      size: 2 + Math.random() * 5, rotation: Math.random() * Math.PI, rotSpeed: 0.01 + Math.random() * 0.03,
      hue: Math.random() > 0.5 ? 280 + Math.random() * 30 : 40 + Math.random() * 15,
    }));

    const animate = (ts) => {
      if (!startRef.current) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / DURATION, 1);
      const ease = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2;

      ctx.fillStyle = `rgba(8,4,16,${0.1 + ease * 0.08})`;
      ctx.fillRect(0, 0, W, H);

      RINGS.forEach(r => {
        r.z += r.speed * (0.5 + ease * 3.5); if (r.z > 1) r.z -= 1;
        const p = 1 / (1.001 - r.z), rad = p * (30 + ease * 110);
        if (rad > Math.max(W, H) * 1.5) return;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(${r.hue}, ${r.sat}%, ${r.light}%, ${Math.min(r.z * 0.6, 0.3) * (1 - progress * 0.2)})`;
        ctx.lineWidth = 0.5 + r.z * 3; ctx.stroke();
      });

      // Aurora ribbons
      if (ease > 0.05) {
        ctx.save(); ctx.globalAlpha = ease * 0.12;
        for (let r = 0; r < 4; r++) {
          ctx.beginPath();
          const yBase = cy + (r - 1.5) * H * 0.12;
          const t = ts * 0.001;
          for (let x = 0; x < W; x += 3) {
            const y = yBase + Math.sin(x * 0.005 + t + r * 2) * 60 * ease + Math.sin(x * 0.01 + t * 1.5 + r) * 30 * ease;
            x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `hsla(${280 + r * 20}, 70%, 75%, 0.5)`;
          ctx.lineWidth = 3 + ease * 4; ctx.stroke();
        }
        ctx.restore();
      }

      CRYSTALS.forEach(c => {
        c.angle += (0.005 + ease * 0.02); c.rotation += c.rotSpeed;
        c.dist = Math.max(0.01, c.dist - c.speed * ease * 1.5);
        if (c.dist < 0.02) { c.dist = 0.3 + Math.random() * 0.4; c.angle = Math.random() * Math.PI * 2; }
        const px = cx + Math.cos(c.angle) * c.dist * W * 0.6;
        const py = cy + Math.sin(c.angle) * c.dist * H * 0.6;
        const sz = c.size * (0.5 + ease * 1.5);
        const alpha = (1 - c.dist) * 0.5 * (0.4 + ease * 0.6);
        ctx.save(); ctx.translate(px, py); ctx.rotate(c.rotation);
        ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.5, 0); ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.5, 0); ctx.closePath();
        ctx.fillStyle = `hsla(${c.hue}, 70%, 80%, ${alpha})`; ctx.fill();
        ctx.restore();
      });

      STARS.forEach(s => {
        s.dist += s.speed * (0.3 + ease * 5); if (s.dist > 0.85) s.dist = 0.02 + Math.random() * 0.04;
        const x1 = cx + Math.cos(s.angle) * s.dist * W * 0.55, y1 = cy + Math.sin(s.angle) * s.dist * H * 0.55;
        const x2 = cx + Math.cos(s.angle) * (s.dist + s.trail * (1 + ease * 4)) * W * 0.55;
        const y2 = cy + Math.sin(s.angle) * (s.dist + s.trail * (1 + ease * 4)) * H * 0.55;
        const alpha = Math.min(s.dist * 2, 1) * (0.4 + ease * 0.6);
        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, s.color.replace("hsl", "hsla").replace(")", `, ${alpha})`));
        grad.addColorStop(1, s.color.replace("hsl", "hsla").replace(")", ", 0)"));
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        ctx.strokeStyle = grad; ctx.lineWidth = s.width * (0.5 + ease * 2); ctx.stroke();
      });

      const glowR = 90 + ease * 220, ga = 0.06 + ease * 0.18;
      [["200,180,255", 0.4, 1.8], ["255,220,100", 0.65, 1.2], ["255,255,255", 0.9, 0.7]].forEach(([c, r, m]) => {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR * r);
        g.addColorStop(0, `rgba(${c},${ga * m})`); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });

      if (progress > 0.2 && progress < 0.85) {
        const ta = Math.min((progress - 0.2) * 3, 1) * (1 - Math.max(0, (progress - 0.7) / 0.15));
        ctx.save(); ctx.globalAlpha = ta * 0.7; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = `300 ${Math.min(W * 0.03, 24)}px 'Space Grotesk', monospace`;
        ctx.fillStyle = "rgba(200,180,255,0.9)"; ctx.shadowColor = "rgba(180,150,255,0.5)"; ctx.shadowBlur = 25;
        ctx.fillText("ENTERING ERA: FUTURE", cx, cy - 20);
        ctx.font = `200 ${Math.min(W * 0.015, 13)}px 'Space Grotesk', monospace`;
        ctx.fillStyle = "rgba(255,220,150,0.6)"; ctx.fillText("The Visionary Phase", cx, cy + 15);
        ctx.restore();
      }

      if (progress > 0.8) {
        const f = Math.pow((progress - 0.8) / 0.2, 3);
        ctx.fillStyle = `rgba(200,180,255,${f * 0.15})`; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = `rgba(8,4,16,${f})`; ctx.fillRect(0, 0, W, H);
      }

      if (progress < 1) rafRef.current = requestAnimationFrame(animate); else onDone();
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: 100, background: "#080410" }} />;
}
