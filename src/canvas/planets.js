/**
 * Layer 1 — Planet & orbit system
 * 5 colored planets on concentric elliptical orbits.
 * Angular position driven by performance.now() — NEVER reads audio.
 * Completely decoupled from audio playback/pause/seek.
 */

const PLANETS = [
  { oR: 0.95, r: 17, c: '#1a6b5a', sp: 0.12, a: 0.0 },           // outermost  dark cyan-green large
  { oR: 0.79, r: 9,  c: '#4ecb71', sp: 0.20, a: 1.8 },           // outer      bright green small
  { oR: 0.63, r: 13, c: '#1e5a9e', sp: 0.28, a: 3.1 },           // middle     deep blue medium
  { oR: 0.44, r: 7,  c: '#f4c542', sp: 0.42, a: 5.0,             // inner      binary yellow-red tiny
    twin: { r: 5, c: '#d64545', off: 0.25 } },
  { oR: 0.28, r: 8,  c: '#b8b8b8', sp: 0.58, a: 1.2 },           // innermost  light gray small
]

export function drawOrbits(ctx, cx, cy, scl) {
  ctx.strokeStyle = 'rgba(160,150,135,0.25)'
  ctx.lineWidth = Math.max(0.8, scl * 1.2)
  for (const p of PLANETS) {
    const r = p.oR * Math.min(cx, cy)
    ctx.beginPath()
    ctx.ellipse(cx, cy, r, r * 0.42, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
}

export function drawPlanets(ctx, cx, cy, scl) {
  for (const p of PLANETS) {
    const oR = p.oR * Math.min(cx, cy)
    p.a += p.sp * 0.016  // constant angular velocity, frame-rate independent via rAF

    const px = cx + oR * Math.cos(p.a)
    const py = cy + oR * Math.sin(p.a) * 0.42

    // Main body
    ctx.beginPath()
    ctx.arc(px, py, p.r * scl, 0, Math.PI * 2)
    ctx.fillStyle = p.c
    ctx.fill()

    // Subtle glow
    const h = p.c
    ctx.fillStyle = `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},0.15)`
    ctx.beginPath()
    ctx.arc(px, py, p.r * scl * 1.6, 0, Math.PI * 2)
    ctx.fill()

    // Twin planet
    if (p.twin) {
      const ta = p.a + p.twin.off
      const tx = px + Math.cos(ta) * p.r * scl * 1.8
      const ty = py + Math.sin(ta) * p.r * scl * 1.8
      ctx.beginPath()
      ctx.arc(tx, ty, p.twin.r * scl, 0, Math.PI * 2)
      ctx.fillStyle = p.twin.c
      ctx.fill()
      // Connecting line
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(tx, ty)
      ctx.strokeStyle = 'rgba(180,150,120,0.3)'
      ctx.lineWidth = scl * 0.6
      ctx.stroke()
    }
  }
}
