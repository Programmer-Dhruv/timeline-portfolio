import { useEffect, useRef } from "react";

export default function PresentWarp({ onDone }) {
  const canvasRef = useRef();
  const rafRef = useRef();
  const startRef = useRef(null);
  const DURATION = 2400;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    const STARS = Array.from({ length: 380 }, () => {
      const ct = Math.random();
      let color;
      if (ct < 0.4) color = `hsl(${180 + Math.random() * 30}, 100%, ${70 + Math.random() * 25}%)`;
      else if (ct < 0.7) color = `hsl(${140 + Math.random() * 30}, 90%, ${65 + Math.random() * 25}%)`;
      else if (ct < 0.85) color = `hsl(${210 + Math.random() * 40}, 100%, ${70 + Math.random() * 25}%)`;
      else color = `hsl(${80 + Math.random() * 20}, 90%, ${80 + Math.random() * 20}%)`;
      return { angle: Math.random() * Math.PI * 2, dist: 0.02 + Math.random() * 0.08, speed: 0.003 + Math.random() * 0.014, width: 0.3 + Math.random() * 1.8, color, trail: 0.04 + Math.random() * 0.1 };
    });

    const RINGS = Array.from({ length: 22 }, (_, i) => ({ z: i / 22, speed: 0.007 + i * 0.001, hue: [185, 160, 200, 140][i % 4] }));

    const DATA = Array.from({ length: 55 }, () => ({
      angle: Math.random() * Math.PI * 2, dist: 0.1 + Math.random() * 0.5, speed: 0.002 + Math.random() * 0.008,
      size: 1 + Math.random() * 3, hue: 160 + Math.random() * 40, orbit: 0.02 + Math.random() * 0.04,
    }));

    const animate = (ts) => {
      if (!startRef.current) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / DURATION, 1);
      const ease = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2;

      ctx.fillStyle = `rgba(0,8,16,${0.12 + ease * 0.1})`;
      ctx.fillRect(0, 0, W, H);

      RINGS.forEach(r => {
        r.z += r.speed * (0.5 + ease * 3); if (r.z > 1) r.z -= 1;
        const p = 1 / (1.001 - r.z), rad = p * (30 + ease * 100);
        if (rad > Math.max(W, H) * 1.5) return;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(${r.hue}, 100%, 60%, ${Math.min(r.z * 0.7, 0.35) * (1 - progress * 0.3)})`;
        ctx.lineWidth = 0.6 + r.z * 2.5; ctx.stroke();
      });

      // Hex grid overlay
      if (ease > 0.1) {
        ctx.save(); ctx.globalAlpha = ease * 0.08;
        const hexSize = 40; const cols = Math.ceil(W / (hexSize * 1.5)) + 2;
        const rows = Math.ceil(H / (hexSize * Math.sqrt(3))) + 2;
        ctx.strokeStyle = `rgba(0,255,200,0.4)`;
        ctx.lineWidth = 0.5;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = c * hexSize * 1.5 + ((r % 2) * hexSize * 0.75) - W * 0.1;
            const y = r * hexSize * Math.sqrt(3) * 0.5 - H * 0.1;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = Math.PI / 3 * i + Math.PI / 6;
              const hx = x + hexSize * 0.3 * Math.cos(a), hy = y + hexSize * 0.3 * Math.sin(a);
              i === 0 ? ctx.moveTo(hx, hy) : ctx.lineTo(hx, hy);
            }
            ctx.closePath(); ctx.stroke();
          }
        }
        ctx.restore();
      }

      DATA.forEach(p => {
        p.angle += p.orbit * (1 + ease * 4);
        p.dist = Math.max(0.01, p.dist - p.speed * ease * 2);
        if (p.dist < 0.02) { p.dist = 0.3 + Math.random() * 0.4; p.angle = Math.random() * Math.PI * 2; }
        const px = cx + Math.cos(p.angle) * p.dist * W * 0.6;
        const py = cy + Math.sin(p.angle) * p.dist * H * 0.6;
        ctx.beginPath(); ctx.arc(px, py, p.size * (0.5 + ease), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 65%, ${(1 - p.dist) * 0.6 * (0.5 + ease * 0.5)})`;
        ctx.fill();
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

      const glowR = 80 + ease * 200, ga = 0.08 + ease * 0.2;
      [["0,220,255", 0.4, 2], ["0,180,120", 0.7, 1.2], ["100,0,255", 1, 0.8]].forEach(([c, r, m]) => {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR * r);
        g.addColorStop(0, `rgba(${c},${ga * m})`); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });

      if (progress > 0.2 && progress < 0.85) {
        const ta = Math.min((progress - 0.2) * 3, 1) * (1 - Math.max(0, (progress - 0.7) / 0.15));
        ctx.save(); ctx.globalAlpha = ta * 0.7; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = `300 ${Math.min(W * 0.03, 24)}px 'Space Grotesk', monospace`;
        ctx.fillStyle = "rgba(0,220,255,0.9)"; ctx.shadowColor = "rgba(0,220,255,0.5)"; ctx.shadowBlur = 20;
        ctx.fillText("ENTERING ERA: PRESENT", cx, cy - 20);
        ctx.font = `200 ${Math.min(W * 0.015, 13)}px 'Space Grotesk', monospace`;
        ctx.fillStyle = "rgba(0,200,180,0.6)"; ctx.fillText("The Builder Phase", cx, cy + 15);
        ctx.restore();
      }

      if (progress > 0.78) {
        const f = Math.pow((progress - 0.78) / 0.22, 3);
        ctx.fillStyle = `rgba(0,180,220,${f * 0.2})`; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = `rgba(0,8,16,${f})`; ctx.fillRect(0, 0, W, H);
      }

      if (progress < 1) rafRef.current = requestAnimationFrame(animate); else onDone();
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: 100, background: "#000810" }} />;
}
