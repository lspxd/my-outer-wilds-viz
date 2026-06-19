/**
 * Layer 1 — Decorative mini galaxy (right side, slow rotation)
 * NEVER reads audio data.
 */

let particles = []

export function build(w, h, scl) {
  const gx = w * 0.78, gy = h * 0.22
  particles = []
  for (let arm = 0; arm < 4; arm++) {
    const aa = (arm / 4) * Math.PI * 2
    for (let i = 0; i < 60; i++) {
      const t = i / 60
      const dist = t * 35 * scl
      const sa = aa + t * 4.5
      const sc = (1 - t) * 6 * scl + t * 3 * scl
      particles.push({
        x: gx + Math.cos(sa) * dist + (Math.random() - 0.5) * sc,
        y: gy + Math.sin(sa) * dist * 0.55 + (Math.random() - 0.5) * sc,
        r: (1 - t) * 0.8 + 0.2,
        b: (1 - t) * 0.55 + 0.08,
      })
    }
  }
}

export function reset() { particles = [] }

export function draw(ctx, w, h, scl, elapsed) {
  if (!particles.length) build(w, h, scl)

  const gx = w * 0.78, gy = h * 0.22
  const rot = elapsed * 0.08

  for (const p of particles) {
    const a = Math.atan2(p.y - gy, p.x - gx) + rot
    const d = Math.sqrt((p.x - gx) ** 2 + (p.y - gy) ** 2)
    ctx.beginPath()
    ctx.arc(gx + Math.cos(a) * d, gy + Math.sin(a) * d, p.r * scl * 0.5, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(160,150,140,${p.b})`
    ctx.fill()
  }

  // Central glow
  const gl = ctx.createRadialGradient(gx, gy, 0, gx, gy, 10 * scl)
  gl.addColorStop(0, 'rgba(200,190,170,0.2)')
  gl.addColorStop(1, 'rgba(200,190,170,0)')
  ctx.fillStyle = gl
  ctx.beginPath()
  ctx.arc(gx, gy, 14 * scl, 0, Math.PI * 2)
  ctx.fill()
}
