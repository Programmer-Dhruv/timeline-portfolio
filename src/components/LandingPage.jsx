import { useEffect, useRef, useState } from "react";

export default function LandingPage({ onEnter }) {
  const canvasRef = useRef();
  const rafRef    = useRef();
  const exitRef   = useRef(false);
  const phaseRef  = useRef("storm");
  const startRef  = useRef(null);
  const mouseRef  = useRef({ x: 0.5, y: 0.5 });
  const [phase, setPhase]       = useState("storm");
  const [exitP, setExitP]       = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext("2d");
    let frameCount = 0;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const onMouse = (e) => {
      mouseRef.current.x = e.clientX / window.innerWidth;
      mouseRef.current.y = e.clientY / window.innerHeight;
    };
    window.addEventListener("mousemove", onMouse);

    // ── FLOATING PARTICLES ──
    const PARTICLE_COUNT = 150;
    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0005,
      vy: (Math.random() - 0.5) * 0.0005,
      size: 0.5 + Math.random() * 2.5,
      hue: Math.random() < 0.4 ? 180 + Math.random() * 30 : Math.random() < 0.7 ? 280 + Math.random() * 40 : 40 + Math.random() * 20,
      alpha: 0.15 + Math.random() * 0.5,
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.5 + Math.random() * 2,
    }));

    // ── ENERGY PULSE RINGS ──
    const pulseRings = [];
    let lastPulseTime = 0;

    // ── ORBITING SHAPES ──
    const orbitShapes = Array.from({ length: 8 }, (_, i) => ({
      angle: (i / 8) * Math.PI * 2,
      radius: 0.18 + (i % 3) * 0.04,
      speed: 0.008 + (i % 4) * 0.003,
      size: 6 + Math.random() * 8,
      sides: i % 2 === 0 ? 6 : 3, // hex or triangle
      hue: [195, 280, 340, 45][i % 4],
      rotSpeed: (Math.random() - 0.5) * 0.03,
      rot: 0,
    }));

    // ── ENERGY TENDRILS ──
    const tendrils = Array.from({ length: 6 }, (_, i) => ({
      angle: (i / 6) * Math.PI * 2,
      length: 0.15 + Math.random() * 0.1,
      speed: 0.01 + Math.random() * 0.005,
      width: 0.5 + Math.random() * 1,
      hue: [195, 280][i % 2],
      offset: Math.random() * Math.PI * 2,
    }));

    // ── INDIVIDUAL ELEMENT OFFSCREEN CANVASES ──
    const makeEl = () => {
      const c = document.createElement("canvas");
      return { c, ctx: c.getContext("2d") };
    };

    const elName    = makeEl();
    const elSub     = makeEl();
    const elEnter   = makeEl();
    const elTopLeft = makeEl();
    const elTopRight= makeEl();
    const elBotBar  = makeEl();
    const elCorners = makeEl();
    const elGrid    = makeEl();

    // draw each element to its own canvas
    const prepElements = () => {
      const W = canvas.width, H = canvas.height;

      // ── GRID ──
      elGrid.c.width = W; elGrid.c.height = H;
      elGrid.ctx.clearRect(0,0,W,H);
      const gs = Math.round(W/22);
      for (let x=0;x<W;x+=gs){
        elGrid.ctx.strokeStyle = `rgba(0,255,200,${0.03 + Math.sin(frameCount * 0.02 + x * 0.01) * 0.015})`;
        elGrid.ctx.lineWidth = 1;
        elGrid.ctx.beginPath();elGrid.ctx.moveTo(x,0);elGrid.ctx.lineTo(x,H);elGrid.ctx.stroke();
      }
      for (let y=0;y<H;y+=gs){
        elGrid.ctx.strokeStyle = `rgba(0,255,200,${0.03 + Math.sin(frameCount * 0.02 + y * 0.01) * 0.015})`;
        elGrid.ctx.lineWidth = 1;
        elGrid.ctx.beginPath();elGrid.ctx.moveTo(0,y);elGrid.ctx.lineTo(W,y);elGrid.ctx.stroke();
      }

      // ── NAME ── (responsive: cap for mobile)
      const isMobile = W < 768;
      const fs = isMobile ? Math.min(W*0.22, H*0.18, 80) : Math.min(W*0.17, H*0.22, 155);
      elName.c.width = W; elName.c.height = H;
      elName.ctx.clearRect(0,0,W,H);

      // Radial pulse glow behind the name
      const pulseRadius = fs * 1.8 + Math.sin(frameCount * 0.03) * fs * 0.3;
      const pulseAlpha = phaseRef.current === "ready" ? 0.12 + Math.sin(frameCount * 0.04) * 0.04 : 0.05;
      const radGlow = elName.ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, pulseRadius);
      radGlow.addColorStop(0, `rgba(0,220,255,${pulseAlpha * 1.5})`);
      radGlow.addColorStop(0.3, `rgba(160,0,255,${pulseAlpha})`);
      radGlow.addColorStop(0.6, `rgba(255,60,120,${pulseAlpha * 0.5})`);
      radGlow.addColorStop(1, "rgba(0,0,0,0)");
      elName.ctx.fillStyle = radGlow;
      elName.ctx.fillRect(0, 0, W, H);

      elName.ctx.font        = `900 ${fs}px 'Space Grotesk', monospace`;
      elName.ctx.textAlign   = "center";
      elName.ctx.textBaseline= "middle";

      // Multi-layer glow text
      elName.ctx.shadowColor = "rgba(0,220,255,0.6)";
      elName.ctx.shadowBlur  = 40;
      elName.ctx.fillStyle   = "rgba(0,220,255,0.15)";
      elName.ctx.fillText("DHRUV", W/2, H/2);

      elName.ctx.shadowColor = "rgba(255,255,255,0.8)";
      elName.ctx.shadowBlur  = 20;
      elName.ctx.fillStyle   = "#fff";
      elName.ctx.fillText("DHRUV", W/2, H/2);
      elName.ctx.shadowBlur  = 0;

      // Subtle outline stroke
      elName.ctx.strokeStyle = "rgba(0,220,255,0.2)";
      elName.ctx.lineWidth = 1;
      elName.ctx.strokeText("DHRUV", W/2, H/2);

      // ── SUBTITLE (character-by-character wave) ──
      const sf = Math.max(9, Math.min(W*0.022, isMobile ? 12 : 15));
      elSub.c.width = W; elSub.c.height = H;
      elSub.ctx.clearRect(0,0,W,H);
      elSub.ctx.font        = `400 ${sf}px 'Space Grotesk', monospace`;
      elSub.ctx.textBaseline= "middle";
      const subText = "DEVELOPER  ·  CREATOR  ·  DREAMER";
      const subY = H/2 + fs*0.7;
      // Measure total width to center
      elSub.ctx.textAlign = "left";
      const totalW = elSub.ctx.measureText(subText).width;
      let charX = W/2 - totalW/2;
      for (let ci = 0; ci < subText.length; ci++) {
        const ch = subText[ci];
        const wave = Math.sin(frameCount * 0.04 + ci * 0.3) * 3;
        const charAlpha = 0.35 + Math.sin(frameCount * 0.03 + ci * 0.2) * 0.15;
        const charHue = ci % 3 === 0 ? `rgba(0,220,255,${charAlpha})` : ci % 3 === 1 ? `rgba(200,170,255,${charAlpha})` : `rgba(200,210,255,${charAlpha})`;
        elSub.ctx.fillStyle = charHue;
        elSub.ctx.fillText(ch, charX, subY + wave);
        charX += elSub.ctx.measureText(ch).width;
      }

      // ── ENTER BUTTON ──
      elEnter.c.width = W; elEnter.c.height = H;
      elEnter.ctx.clearRect(0,0,W,H);
      if (phaseRef.current === "ready") {
        const ef = Math.max(9, Math.min(W*0.022, isMobile ? 11 : 13));
        const btnY = H/2 + fs*0.7 + sf*4;
        const btnW = isMobile ? W*0.55 : W*0.24, btnH = isMobile ? sf*3.5 : sf*3;
        const btnX = W/2 - btnW/2;

        // Button glow background
        const btnGlow = elEnter.ctx.createLinearGradient(btnX, btnY - btnH/2, btnX + btnW, btnY + btnH/2);
        const glowPulse = 0.06 + Math.sin(frameCount * 0.06) * 0.04;
        btnGlow.addColorStop(0, `rgba(0,220,255,${glowPulse})`);
        btnGlow.addColorStop(0.5, `rgba(160,0,255,${glowPulse * 0.7})`);
        btnGlow.addColorStop(1, `rgba(0,220,255,${glowPulse})`);
        elEnter.ctx.fillStyle = btnGlow;
        elEnter.ctx.fillRect(btnX, btnY - btnH/2, btnW, btnH);

        // Animated border
        const borderAlpha = 0.5 + Math.sin(frameCount * 0.05) * 0.3;
        const borderGrad = elEnter.ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY);
        borderGrad.addColorStop(0, `rgba(0,220,255,${borderAlpha})`);
        borderGrad.addColorStop(0.5, `rgba(160,0,255,${borderAlpha})`);
        borderGrad.addColorStop(1, `rgba(0,220,255,${borderAlpha})`);
        elEnter.ctx.strokeStyle = borderGrad;
        elEnter.ctx.lineWidth   = 1.5;
        elEnter.ctx.strokeRect(btnX, btnY - btnH/2, btnW, btnH);

        // Corner accents on button
        const ca = 8;
        elEnter.ctx.strokeStyle = `rgba(0,220,255,${0.8 + Math.sin(frameCount * 0.08) * 0.2})`;
        elEnter.ctx.lineWidth = 2;
        [[btnX,btnY-btnH/2,1,1],[btnX+btnW,btnY-btnH/2,-1,1],[btnX,btnY+btnH/2,1,-1],[btnX+btnW,btnY+btnH/2,-1,-1]].forEach(([cx,cy,dx,dy])=>{
          elEnter.ctx.beginPath();
          elEnter.ctx.moveTo(cx+dx*ca,cy);
          elEnter.ctx.lineTo(cx,cy);
          elEnter.ctx.lineTo(cx,cy+dy*ca);
          elEnter.ctx.stroke();
        });

        elEnter.ctx.font        = `600 ${ef}px 'Space Grotesk', monospace`;
        elEnter.ctx.textAlign   = "center";
        elEnter.ctx.textBaseline= "middle";
        elEnter.ctx.shadowColor = "#00dcff";
        elEnter.ctx.shadowBlur  = 20;
        elEnter.ctx.fillStyle   = "#00dcff";
        elEnter.ctx.fillText("[ ENTER THE TIMELINE ]", W/2, btnY);
        elEnter.ctx.shadowBlur  = 0;
      }

      // ── TOP LEFT ──
      const tf = Math.max(8, Math.min(W*0.015, isMobile ? 10 : 12));
      elTopLeft.c.width = W; elTopLeft.c.height = H;
      elTopLeft.ctx.clearRect(0,0,W,H);
      elTopLeft.ctx.font      = `600 ${tf}px 'Space Grotesk', monospace`;
      elTopLeft.ctx.textAlign = "left";
      elTopLeft.ctx.textBaseline = "top";
      const isUnstable = phaseRef.current==="storm"||phaseRef.current==="clearing";
      elTopLeft.ctx.fillStyle = isUnstable ? "rgba(255,40,100,0.8)" : "rgba(0,220,255,0.7)";
      elTopLeft.ctx.fillText("TIMELINE_OS v1.0.0", W*0.04, H*0.03);
      elTopLeft.ctx.fillStyle = isUnstable ? "rgba(255,180,0,0.7)" : "rgba(160,0,255,0.6)";
      elTopLeft.ctx.fillText(
        isUnstable ? "⚡ T-SYS BREACH" : "◉ LIVE SESSION",
        W*0.04, H*0.03 + tf*1.8
      );

      // ── TOP RIGHT ──
      elTopRight.c.width = W; elTopRight.c.height = H;
      elTopRight.ctx.clearRect(0,0,W,H);
      elTopRight.ctx.font        = `600 ${tf}px 'Space Grotesk', monospace`;
      elTopRight.ctx.textAlign   = "right";
      elTopRight.ctx.textBaseline= "top";
      elTopRight.ctx.fillStyle   = isUnstable ? "rgba(255,40,100,0.8)" : "rgba(0,255,150,0.7)";
      elTopRight.ctx.fillText(
        isUnstable ? "⚠ SYSTEM UNSTABLE" : "◉ SYSTEM ONLINE",
        W*0.96, H*0.03
      );
      elTopRight.ctx.fillStyle = "rgba(255,200,0,0.6)";
      elTopRight.ctx.fillText("PORTAL: " + (isUnstable?"UNSTABLE":"READY"), W*0.96, H*0.03+tf*1.8);

      // ── BOTTOM BAR ──
      elBotBar.c.width = W; elBotBar.c.height = H;
      elBotBar.ctx.clearRect(0,0,W,H);
      elBotBar.ctx.font           = `500 ${tf}px 'Space Grotesk', monospace`;
      elBotBar.ctx.textBaseline   = "bottom";
      elBotBar.ctx.textAlign      = "left";
      elBotBar.ctx.fillStyle      = "rgba(0,220,255,0.35)";
      elBotBar.ctx.fillText("LAT: 23.2599°N  ·  LONG: 77.4126°E", W*0.04, H*0.975);
      elBotBar.ctx.textAlign      = "center";
      elBotBar.ctx.fillStyle      = "rgba(255,80,180,0.45)";
      elBotBar.ctx.fillText("⚠ VOID ANOMALY ACTIVE", W/2, H*0.975);
      elBotBar.ctx.textAlign      = "right";
      elBotBar.ctx.fillStyle      = phaseRef.current==="storm"
        ? "rgba(255,40,100,0.7)" : "rgba(0,255,150,0.5)";
      elBotBar.ctx.fillText(
        phaseRef.current==="storm"||phaseRef.current==="clearing" ? "VOID: ACTIVE" : "VOID: CONTAINED",
        W*0.96, H*0.975
      );

      // ── CORNERS ──
      elCorners.c.width = W; elCorners.c.height = H;
      elCorners.ctx.clearRect(0,0,W,H);
      const cs  = Math.min(W,H)*0.05;
      const pad = Math.min(W,H)*0.025;
      [[pad,pad],[W-pad,pad],[pad,H-pad],[W-pad,H-pad]].forEach(([cx,cy],i)=>{
        const xd=i%2===0?1:-1, yd=i<2?1:-1;
        // Outer glow
        elCorners.ctx.shadowColor = isUnstable ? "#ff2864" : "#00dcff";
        elCorners.ctx.shadowBlur = 8;
        elCorners.ctx.strokeStyle = isUnstable ? "rgba(255,40,100,0.8)" : "rgba(0,220,255,0.7)";
        elCorners.ctx.lineWidth   = 2;
        elCorners.ctx.beginPath();
        elCorners.ctx.moveTo(cx+xd*cs,cy);
        elCorners.ctx.lineTo(cx,cy);
        elCorners.ctx.lineTo(cx,cy+yd*cs);
        elCorners.ctx.stroke();
        elCorners.ctx.shadowBlur = 0;
      });
    };

    // ── DISTORT one element canvas onto main canvas ──
    const distortDraw = (src, glitch, seed) => {
      const W = canvas.width, H = canvas.height;
      if (glitch < 0.01) { ctx.drawImage(src, 0, 0); return; }

      const slices = Math.floor(3 + glitch * 14);
      const sliceH = H / slices;

      for (let i = 0; i < slices; i++) {
        const sy = i * sliceH;
        const sh = sliceH + 1;
        const noise  = Math.sin(seed * 13.7 + i * 2.3 + frameCount * 0.15) * glitch;
        const shiftX = noise * W * 0.06 * (Math.random() < 0.3 ? 3 : 1);
        const shiftY = Math.sin(seed*7+i*1.4+frameCount*0.08)*glitch*H*0.008;
        const scaleX = 1 + Math.sin(seed*5+i+frameCount*0.1)*glitch*0.04;

        ctx.save();
        ctx.rect(0, sy, W, sh);
        ctx.clip();
        ctx.transform(scaleX, 0, 0, 1, shiftX, shiftY);
        ctx.drawImage(src, 0, 0);
        ctx.restore();
      }

      // RGB split per element
      if (glitch > 0.2) {
        const split = glitch * 12 * Math.sin(seed*3.3+frameCount*0.2);
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = glitch * 0.3;
        ctx.filter = "url(#rOnly)";
        ctx.drawImage(src, split, 0);
        ctx.filter = "url(#bOnly)";
        ctx.drawImage(src, -split, 0);
        ctx.filter = "none";
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      }
    };

    // ── MAIN LOOP ──
    const loop = (ts) => {
      if (!startRef.current) startRef.current = ts;
      frameCount++;
      const elapsed = ts - startRef.current;
      const W = canvas.width, H = canvas.height;
      const ph = phaseRef.current;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      // glitch amount per phase
      const stormEnd    = 2800;
      const clearEnd    = 4600;
      let glitch = 0;
      if (ph === "storm") {
        glitch = 0.7 + Math.sin(frameCount*0.12)*0.3;
      } else if (ph === "clearing") {
        const p = Math.min((elapsed - stormEnd)/(clearEnd-stormEnd), 1);
        glitch  = (1-p) * 0.9;
      } else {
        glitch = 0;
      }

      if (frameCount % 3 === 0 || glitch === 0) prepElements();

      // ── CLEAR with deep space gradient ──
      const bgGrad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W,H)*0.7);
      bgGrad.addColorStop(0, "rgba(8,4,20,1)");
      bgGrad.addColorStop(0.5, "rgba(4,2,12,1)");
      bgGrad.addColorStop(1, "rgba(0,0,2,1)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0,0,W,H);

      // ── FLOATING PARTICLES (mouse-reactive) ──
      particles.forEach(p => {
        p.x += p.vx + (mx - 0.5) * 0.0001;
        p.y += p.vy + (my - 0.5) * 0.0001;
        p.pulse += p.pulseSpeed * 0.02;
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;
        if (p.y < -0.05) p.y = 1.05;
        if (p.y > 1.05) p.y = -0.05;

        const px = p.x * W;
        const py = p.y * H;
        const pAlpha = p.alpha * (0.5 + Math.sin(p.pulse) * 0.5);
        const pSize = p.size * (0.8 + Math.sin(p.pulse) * 0.2);

        ctx.beginPath();
        ctx.arc(px, py, pSize, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue},80%,65%,${pAlpha * (ph === "storm" ? 0.3 : 1)})`;
        ctx.fill();

        // Tiny glow
        if (pSize > 1.5) {
          ctx.beginPath();
          ctx.arc(px, py, pSize * 3, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${p.hue},80%,65%,${pAlpha * 0.08})`;
          ctx.fill();
        }
      });

      // ── PARTICLE CONNECTIONS (nearby particles draw lines) ──
      if (ph !== "storm") {
        const connDist = W * 0.08;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const dx = (particles[i].x - particles[j].x) * W;
            const dy = (particles[i].y - particles[j].y) * H;
            const d = Math.sqrt(dx*dx + dy*dy);
            if (d < connDist) {
              const alpha = (1 - d/connDist) * 0.1;
              ctx.beginPath();
              ctx.moveTo(particles[i].x * W, particles[i].y * H);
              ctx.lineTo(particles[j].x * W, particles[j].y * H);
              ctx.strokeStyle = `rgba(0,220,255,${alpha})`;
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
          }
        }
      }

      // ── ENERGY PULSE RINGS (from center, expanding) ──
      if (ph === "ready" && frameCount - lastPulseTime > 90) {
        pulseRings.push({ radius: 0, alpha: 0.3, speed: 1.5 + Math.random() });
        lastPulseTime = frameCount;
      }
      for (let i = pulseRings.length - 1; i >= 0; i--) {
        const ring = pulseRings[i];
        ring.radius += ring.speed;
        ring.alpha *= 0.985;
        if (ring.alpha < 0.01) { pulseRings.splice(i, 1); continue; }
        const r = ring.radius;
        ctx.beginPath();
        ctx.arc(W/2, H/2, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0,220,255,${ring.alpha * 0.5})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        // Second ring with purple
        ctx.beginPath();
        ctx.arc(W/2, H/2, r * 0.85, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(160,0,255,${ring.alpha * 0.3})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // ── ORBITING SHAPES ──
      if (ph !== "storm") {
        orbitShapes.forEach(s => {
          s.angle += s.speed;
          s.rot += s.rotSpeed;
          const ox = W/2 + Math.cos(s.angle) * s.radius * W;
          const oy = H/2 + Math.sin(s.angle) * s.radius * H * 0.6;
          const sAlpha = 0.25 + Math.sin(frameCount * 0.03 + s.angle) * 0.1;
          ctx.save();
          ctx.translate(ox, oy);
          ctx.rotate(s.rot);
          ctx.beginPath();
          for (let v = 0; v <= s.sides; v++) {
            const a = (v / s.sides) * Math.PI * 2 - Math.PI / 2;
            const sx = Math.cos(a) * s.size;
            const sy = Math.sin(a) * s.size;
            if (v === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.strokeStyle = `hsla(${s.hue},80%,60%,${sAlpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        });
      }

      // ── ENERGY TENDRILS (from center outward, wavy) ──
      if (ph === "ready" || ph === "clear") {
        tendrils.forEach(t => {
          const cx = W/2, cy = H/2;
          ctx.beginPath();
          const steps = 30;
          for (let s = 0; s <= steps; s++) {
            const p = s / steps;
            const len = t.length * Math.min(W, H) * (0.8 + Math.sin(frameCount * 0.02 + t.offset) * 0.2);
            const baseAngle = t.angle + Math.sin(frameCount * t.speed + t.offset) * 0.3;
            const wobble = Math.sin(p * 8 + frameCount * 0.05 + t.offset) * p * 20;
            const mx2 = (mouseRef.current.x - 0.5) * p * 15;
            const my2 = (mouseRef.current.y - 0.5) * p * 15;
            const tx = cx + Math.cos(baseAngle) * len * p + wobble * Math.cos(baseAngle + Math.PI/2) + mx2;
            const ty = cy + Math.sin(baseAngle) * len * p + wobble * Math.sin(baseAngle + Math.PI/2) + my2;
            if (s === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
          }
          const tAlpha = 0.08 + Math.sin(frameCount * 0.03 + t.offset) * 0.04;
          ctx.strokeStyle = `hsla(${t.hue},80%,60%,${tAlpha})`;
          ctx.lineWidth = t.width;
          ctx.stroke();
        });
      }

      // ── DRAW EACH ELEMENT WITH ITS OWN DISTORTION ──
      distortDraw(elGrid.c, glitch * 0.4, 1);
      distortDraw(elCorners.c, glitch * 0.7, 2);
      distortDraw(elTopLeft.c, glitch * 0.85, 3);
      distortDraw(elTopRight.c, glitch * 0.9, 4);
      distortDraw(elBotBar.c, glitch * 0.8, 5);
      distortDraw(elSub.c, glitch * 0.75, 6);
      distortDraw(elName.c, glitch * 1.0, 7);
      distortDraw(elEnter.c, glitch * 0.3, 8);

      // ── NOISE OVERLAY ──
      if (glitch > 0.01) {
        const noiseAmt = glitch * 0.5;
        const tileSize = 2;
        for (let y=0; y<H; y+=tileSize) {
          for (let x=0; x<W; x+=tileSize) {
            if (Math.random() > noiseAmt) continue;
            const v = Math.floor(Math.random()*200);
            const r = Math.random();
            ctx.fillStyle = r<0.33 ? `rgba(${v},0,40,0.5)`
                          : r<0.66 ? `rgba(0,20,${v},0.4)`
                          :           `rgba(${v},${v},${v},0.3)`;
            ctx.fillRect(x, y, tileSize, tileSize);
          }
        }

        // horizontal scan bars with color
        const bars = Math.floor(glitch * 8);
        for (let b=0;b<bars;b++) {
          const by  = Math.random()*H;
          const bh  = 1+Math.random()*(H*0.04);
          const col = Math.random()<0.5 ? `rgba(255,40,100,${glitch*0.25})` : `rgba(0,140,255,${glitch*0.2})`;
          ctx.fillStyle = col;
          ctx.fillRect(0, by, W, bh);
        }
      }

      // ── SCAN LINE (always, cyan) ──
      ctx.fillStyle = "rgba(0,220,255,0.04)";
      ctx.fillRect(0, (frameCount*1.8)%H, W, 2);

      // ── CRT SCANLINES ──
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      for (let y=0; y<H; y+=4) ctx.fillRect(0,y,W,1);

      // ── AMBIENT VIGNETTE ──
      const vig = ctx.createRadialGradient(W/2, H/2, W*0.25, W/2, H/2, W*0.75);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.5)");
      ctx.fillStyle = vig;
      ctx.fillRect(0,0,W,H);

      // exit flash
      if (exitRef.current && exitP > 0.7) {
        const f = Math.pow((exitP-0.7)/0.3, 2);
        ctx.fillStyle = `rgba(0,220,255,${f * 0.3})`;
        ctx.fillRect(0,0,W,H);
        ctx.fillStyle = `rgba(255,255,255,${f})`;
        ctx.fillRect(0,0,W,H);
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    // phase timeline
    const t1 = setTimeout(()=>{ phaseRef.current="clearing"; setPhase("clearing"); }, 2800);
    const t2 = setTimeout(()=>{ phaseRef.current="clear";    setPhase("clear");    }, 4600);
    const t3 = setTimeout(()=>{ phaseRef.current="ready";    setPhase("ready");    }, 5400);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouse);
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
    };
  }, []);

  const handleEnter = () => {
    if (exitRef.current || phase !== "ready") return;
    exitRef.current = true;
    phaseRef.current = "storm";
    setPhase("storm");
    let start = null;
    const animate = ts => {
      if (!start) start = ts;
      const p = Math.min((ts-start)/900, 1);
      setExitP(p);
      if (p<1) requestAnimationFrame(animate);
      else onEnter();
    };
    requestAnimationFrame(animate);
  };

  return (
    <div
      onClick={phase==="ready" ? handleEnter : undefined}
      style={{
        position:"fixed", inset:0,
        cursor: phase==="ready"?"pointer":"default",
        userSelect:"none", overflow:"hidden",
        background:"#000",
      }}
    >
      {/* SVG color filters */}
      <svg style={{position:"absolute",width:0,height:0,overflow:"hidden"}}>
        <defs>
          <filter id="rOnly">
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/>
          </filter>
          <filter id="bOnly">
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"/>
          </filter>
        </defs>
      </svg>

      <canvas
        ref={canvasRef}
        style={{ position:"absolute", inset:0, width:"100%", height:"100%", display:"block" }}
      />
    </div>
  );
}