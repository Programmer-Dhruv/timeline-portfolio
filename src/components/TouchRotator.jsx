import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

/**
 * Full camera controller:
 * - Desktop: drag to rotate, scroll wheel to zoom
 * - Mobile: swipe to rotate, pinch to zoom
 * Attaches native DOM listeners on the canvas for reliable input.
 */
export default function TouchRotator({ targetRef, sensitivity = 3, damping = 0.93, maxX = 0.5, maxY = 0.3, minZoom = 3, maxZoom = 12 }) {
  const { gl, camera } = useThree();
  const state = useRef({
    dragging: false,
    lastX: 0, lastY: 0,
    velX: 0, velY: 0,
    rotX: 0, rotY: 0,
    // Pinch
    pinching: false,
    pinchDist: 0,
    // Zoom
    targetZoom: camera.position.z,
  });

  useEffect(() => {
    const el = gl.domElement;
    const s = state.current;
    s.targetZoom = camera.position.z;

    // ── POINTER (mouse + touch single finger) ──
    const onDown = (e) => {
      if (e.touches && e.touches.length > 1) return; // let pinch handle multi-touch
      s.dragging = true;
      const x = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      const y = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
      s.lastX = x; s.lastY = y;
      s.velX = 0; s.velY = 0;
    };
    const onMove = (e) => {
      // Pinch zoom (2 fingers)
      if (e.touches && e.touches.length === 2) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (s.pinching) {
          const delta = (s.pinchDist - dist) * 0.02;
          s.targetZoom = Math.max(minZoom, Math.min(maxZoom, s.targetZoom + delta));
        }
        s.pinching = true;
        s.pinchDist = dist;
        return;
      }
      if (!s.dragging) return;
      const x = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      const y = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
      const dx = (x - s.lastX) / window.innerWidth * sensitivity;
      const dy = (y - s.lastY) / window.innerHeight * sensitivity;
      s.velX = dx;
      s.velY = -dy;
      s.rotX += dx;
      s.rotY -= dy;
      s.lastX = x; s.lastY = y;
    };
    const onUp = () => { s.dragging = false; s.pinching = false; };

    // ── MOUSE WHEEL → zoom ──
    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY * 0.005;
      s.targetZoom = Math.max(minZoom, Math.min(maxZoom, s.targetZoom + delta));
    };

    el.addEventListener("pointerdown", onDown, { passive: false });
    el.addEventListener("pointermove", onMove, { passive: false });
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointerleave", onUp);
    el.addEventListener("touchstart", onDown, { passive: false });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerleave", onUp);
      el.removeEventListener("touchstart", onDown);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [gl, sensitivity, minZoom, maxZoom]);

  useFrame(() => {
    const s = state.current;
    if (!targetRef.current) return;

    // Rotation momentum
    if (!s.dragging) {
      s.velX *= damping;
      s.velY *= damping;
      s.rotX += s.velX;
      s.rotY += s.velY;
    }
    // Clamp Y rotation
    s.rotY = Math.max(-maxY, Math.min(maxY, s.rotY));

    // Smooth lerp rotation
    targetRef.current.rotation.y += (s.rotX - targetRef.current.rotation.y) * 0.08;
    targetRef.current.rotation.x += (s.rotY - targetRef.current.rotation.x) * 0.08;

    // Smooth zoom
    camera.position.z += (s.targetZoom - camera.position.z) * 0.08;
  });

  return null; // No mesh needed — uses native DOM events
}
