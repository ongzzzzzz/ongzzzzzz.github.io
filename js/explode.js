/**
 * explode.js — generic "blow it all up" physics for absolutely positioned elements.
 *
 * Give it particles shaped like { el, ox, oy, w, h }: an element whose resting
 * top-left corner is at (ox, oy) inside `stage`. The engine only ever sets
 * el.style.transform, so the resting layout is never touched.
 *
 *   const boom = createExploder(stage, { bounds: () => ({ left, right, bottom }) });
 *   boom.setParticles(list);
 *   boom.explode();   // fling everything
 *   boom.reset();     // everything glides home (returns a promise)
 */

export function createExploder(stage, options = {}) {
  const CFG = {
    gravity: 0.35,          // px / frame²
    drag: 0.992,            // air resistance per frame
    restitution: 0.45,      // bounciness off walls and floor
    floorFriction: 0.82,    // horizontal slowdown when touching the floor
    explosionForce: 22,
    spin: 14,               // max initial spin, deg / frame
    mouseRadius: 110,
    mouseStrength: 2.4,
    clickBlast: 26,         // impulse when clicking/tapping during the chaos
    returnMs: 700,
    // stage-relative walls; defaults to the stage's own box
    bounds: () => ({ left: 0, right: stage.clientWidth, bottom: stage.clientHeight }),
    ...options,
  };

  let particles = [];
  let running = false;
  let rafId = 0;
  const mouse = { x: 0, y: 0, active: false };

  // ---------- input ----------
  function toStage(e) {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  window.addEventListener("pointermove", (e) => {
    const p = toStage(e);
    mouse.x = p.x; mouse.y = p.y; mouse.active = true;
  });
  document.documentElement.addEventListener("pointerleave", () => (mouse.active = false));
  stage.addEventListener("pointerdown", (e) => {
    if (!running) return;
    const { x, y } = toStage(e);
    blast(x, y, CFG.clickBlast, 260);
  });

  // ---------- forces ----------
  function blast(cx, cy, force, radius = Infinity) {
    for (const p of particles) {
      const px = p.ox + p.x + p.w / 2, py = p.oy + p.y + p.h / 2;
      const dx = px - cx, dy = py - cy;
      const d = Math.hypot(dx, dy) || 1;
      if (d > radius) continue;
      const falloff = radius === Infinity ? 1 : 1 - d / radius;
      const k = force * falloff * (0.4 + Math.random() * 0.8);
      p.vx += (dx / d) * k + (Math.random() - 0.5) * force * 0.3;
      p.vy += (dy / d) * k - Math.random() * force * 0.5; // bias upward
      p.va += (Math.random() - 0.5) * CFG.spin;
    }
  }

  function step() {
    const { left, right, bottom } = CFG.bounds();
    const r2 = CFG.mouseRadius * CFG.mouseRadius;

    for (const p of particles) {
      p.vy += CFG.gravity;
      p.vx *= CFG.drag; p.vy *= CFG.drag; p.va *= 0.99;

      if (mouse.active) {
        const dx = p.ox + p.x + p.w / 2 - mouse.x;
        const dy = p.oy + p.y + p.h / 2 - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 > 0) {
          const d = Math.sqrt(d2);
          const f = ((CFG.mouseRadius - d) / CFG.mouseRadius) * CFG.mouseStrength;
          p.vx += (dx / d) * f; p.vy += (dy / d) * f;
          p.va += (Math.random() - 0.5) * f;
        }
      }

      p.x += p.vx; p.y += p.vy; p.a += p.va;

      // walls (rotation ignored for collisions: cheap and looks fine)
      const L = p.ox + p.x, R = L + p.w, B = p.oy + p.y + p.h;
      if (L < left) { p.x = left - p.ox; p.vx = Math.abs(p.vx) * CFG.restitution; }
      else if (R > right) { p.x = right - p.w - p.ox; p.vx = -Math.abs(p.vx) * CFG.restitution; }
      if (B > bottom) {
        p.y = bottom - p.h - p.oy;
        p.vy = -Math.abs(p.vy) * CFG.restitution;
        if (Math.abs(p.vy) < 1) p.vy = 0;
        p.vx *= CFG.floorFriction; p.va *= 0.7;
      }

      p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.a}deg)`;
    }
    rafId = requestAnimationFrame(step);
  }

  // ---------- public API ----------
  return {
    get running() { return running; },

    setParticles(list) {
      particles = list.map((q) => ({ ...q, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0 }));
      for (const p of particles) p.el.style.transformOrigin = "50% 50%";
    },

    /** origin of the blast in stage coords; defaults to the middle of what's on screen */
    explode(cx, cy) {
      if (running || !particles.length) return;
      running = true;
      if (cx === undefined) {
        const r = stage.getBoundingClientRect();
        const top = Math.max(0, -r.top), bot = Math.min(r.height, window.innerHeight - r.top);
        cx = r.width / 2; cy = (top + bot) / 2;
      }
      for (const p of particles) {
        p.el.style.transition = "";
        p.x = p.y = p.vx = p.vy = p.a = p.va = 0;
      }
      blast(cx, cy, CFG.explosionForce);
      rafId = requestAnimationFrame(step);
    },

    reset() {
      running = false;
      cancelAnimationFrame(rafId);
      for (const p of particles) {
        p.el.style.transition = `transform ${CFG.returnMs}ms cubic-bezier(0.25, 1, 0.5, 1)`;
        p.el.style.transform = "translate3d(0, 0, 0) rotate(0deg)";
        p.x = p.y = p.vx = p.vy = p.a = p.va = 0;
      }
      return new Promise((done) => setTimeout(() => {
        if (!running) for (const p of particles) p.el.style.transition = "";
        done();
      }, CFG.returnMs + 30));
    },
  };
}
