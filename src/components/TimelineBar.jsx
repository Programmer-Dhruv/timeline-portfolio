import { useEffect, useState } from "react";

const ERAS = [
  { key: "past", label: "PAST", color: "#ff6622" },
  { key: "present", label: "PRESENT", color: "#00ddff" },
  { key: "future", label: "FUTURE", color: "#bb88ff" },
];

export default function TimelineBar({ currentEra }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { setTimeout(() => setVisible(true), 800); }, []);

  const idx = ERAS.findIndex(e => e.key === currentEra);
  const progress = idx >= 0 ? ((idx + 1) / ERAS.length) * 100 : 0;

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 9998,
      padding: "0 clamp(12px,3vw,24px)",
      opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(-20px)",
      transition: "all 0.8s ease-out",
      pointerEvents: "none",
    }}>
      {/* Track */}
      <div style={{
        width: "100%", height: 3, background: "rgba(255,255,255,0.08)",
        borderRadius: 2, marginTop: 12, position: "relative", overflow: "hidden",
      }}>
        {/* Fill */}
        <div style={{
          width: `${progress}%`, height: "100%",
          background: `linear-gradient(90deg, ${ERAS[0].color}, ${ERAS[Math.min(idx, 2)]?.color || ERAS[0].color})`,
          borderRadius: 2,
          transition: "width 1.2s cubic-bezier(0.23,1,0.32,1)",
          boxShadow: `0 0 12px ${ERAS[idx]?.color || ERAS[0].color}55`,
        }} />
      </div>
      {/* Era dots */}
      <div style={{
        display: "flex", justifyContent: "space-between", marginTop: 6,
        fontFamily: "'Space Grotesk', monospace", fontSize: "clamp(7px,1.5vw,9px)",
        letterSpacing: "0.15em",
      }}>
        {ERAS.map((era, i) => {
          const active = i === idx;
          const passed = i <= idx;
          return (
            <div key={era.key} style={{
              display: "flex", alignItems: "center", gap: 5,
              color: active ? era.color : passed ? `${era.color}88` : "rgba(255,255,255,0.2)",
              transition: "color 0.6s",
            }}>
              <div style={{
                width: active ? 8 : 5, height: active ? 8 : 5, borderRadius: "50%",
                background: active ? era.color : passed ? `${era.color}66` : "rgba(255,255,255,0.15)",
                boxShadow: active ? `0 0 10px ${era.color}88` : "none",
                transition: "all 0.6s",
              }} />
              <span style={{ textShadow: active ? `0 0 8px ${era.color}44` : "none" }}>{era.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
