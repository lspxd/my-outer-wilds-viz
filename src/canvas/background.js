/**
 * Layer 1 — Static background (paper texture + tree silhouette + text)
 * Rendered once to offscreen canvas. NEVER reads audio data.
 */

let bgCanvas = null

export function getBgCanvas() { return bgCanvas }

export function generate(w, h, cx, cy, scl, fileName, hasAudio) {
  if (w <= 0 || h <= 0) return  // guard: canvas not yet sized
  if (!bgCanvas) bgCanvas = document.createElement('canvas')
  bgCanvas.width = w; bgCanvas.height = h
  const bg = bgCanvas.getContext('2d')

  // Base paper color
  bg.fillStyle = '#f3ede3'
  bg.fillRect(0, 0, w, h)

  // Warm radial gradient
  const g = bg.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7)
  g.addColorStop(0, 'rgba(255,248,235,0)')
  g.addColorStop(0.6, 'rgba(240,230,215,0.4)')
  g.addColorStop(1, 'rgba(225,210,190,0.7)')
  bg.fillStyle = g
  bg.fillRect(0, 0, w, h)

  // Colored speckle noise
  const n = Math.floor(w * h * 0.0008)
  const colors = [
    'rgba(180,60,40,0.09)', 'rgba(50,120,180,0.08)',
    'rgba(160,140,40,0.08)', 'rgba(80,160,80,0.07)',
    'rgba(140,80,160,0.07)', 'rgba(200,140,60,0.08)',
    'rgba(40,40,40,0.05)', 'rgba(60,80,140,0.07)',
  ]
  for (let i = 0; i < n; i++) {
    bg.fillStyle = colors[Math.floor(Math.random() * colors.length)]
    bg.fillRect(Math.random() * w, Math.random() * h, Math.random() * 2.2 + 0.4, Math.random() * 2.2 + 0.4)
  }
  for (let i = 0; i < n * 0.25; i++) {
    bg.fillStyle = `rgba(${150 + Math.random() * 80},${130 + Math.random() * 70},${100 + Math.random() * 80},0.06)`
    bg.fillRect(Math.random() * w, Math.random() * h, Math.random() * 4 + 1, Math.random() * 4 + 1)
  }

  // Alien tree silhouette — bottom right
  drawTrees(bg, w, h, scl)

  // Text
  drawText(bg, w, h, cx, scl, fileName, hasAudio)
}

function drawTrees(bg, w, h, s) {
  const tx = w * 0.62, ty = h * 0.82
  bg.save()
  bg.fillStyle = 'rgba(42,38,32,0.23)'
  bg.strokeStyle = 'rgba(42,38,32,0.23)'
  bg.lineCap = 'round'

  function tree(rx, ry, th, lean) {
    const bx = tx + rx * s, by = ty + ry * s - th * s, topX = bx + lean * s
    bg.beginPath()
    bg.moveTo(bx, ty + ry * s)
    bg.quadraticCurveTo(bx + lean * 0.5 * s, by + th * 0.4 * s, topX, by)
    bg.lineWidth = s * (2 + th * 0.04)
    bg.stroke()
    const cr = th * s * 0.18
    for (let i = 0; i < 5; i++) {
      bg.beginPath()
      bg.ellipse(topX + (Math.random() - 0.5) * cr * 2.5, by + (Math.random() - 0.7) * cr * 1.5, cr * (0.6 + Math.random() * 0.7), cr * (0.4 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2)
      bg.fill()
    }
    for (let i = 0; i < 3; i++) {
      const bx2 = topX + (Math.random() - 0.5) * cr * 2, by2 = by + (Math.random() - 0.4) * cr
      bg.beginPath()
      bg.moveTo(bx2, by2)
      bg.quadraticCurveTo(bx2 + (Math.random() - 0.5) * cr * 2, by2 + cr * 1.2, bx2 + (Math.random() - 0.5) * cr * 3, by2 + cr * 2)
      bg.lineWidth = s * 0.8
      bg.stroke()
    }
  }

  tree(0, 0, 90, -12)
  tree(35, 5, 70, 8)
  tree(-30, 8, 78, -5)
  tree(55, 10, 55, 14)
  tree(-55, 15, 60, -18)
  tree(20, 18, 50, 3)
  tree(-15, 22, 45, -8)

  // Camp dome
  bg.beginPath()
  bg.ellipse(tx + 15 * s, ty - 32 * s, 22 * s, 16 * s, 0, Math.PI, 0)
  bg.fillStyle = 'rgba(42,38,32,0.18)'
  bg.fill()
  // Glowing camp dots
  for (let i = 0; i < 8; i++) {
    bg.beginPath()
    bg.arc(tx + (Math.random() - 0.5) * 60 * s, ty + (Math.random() - 0.7) * 50 * s, s * 1.5, 0, Math.PI * 2)
    bg.fillStyle = `rgba(200,180,140,${0.15 + Math.random() * 0.25})`
    bg.fill()
  }
  bg.restore()
}

function drawText(bg, w, h, cx, scl, fileName, hasAudio) {
  const fT = Math.min(w * 0.022, 30)
  const fS = Math.min(w * 0.016, 20)
  const pad = Math.max(w * 0.03, 20)

  // ── Title: top-right, hand-drawn style ──
  bg.fillStyle = 'rgba(44,38,30,0.78)'
  bg.font = `italic ${fT}px "Segoe Script","Apple Chancery","Comic Sans MS",cursive`
  bg.textAlign = 'right'
  bg.fillText('Outer Wilds - ORIGINAL SOUNDTRACK', w - pad, Math.max(fT * 1.8, 40))

  bg.fillStyle = 'rgba(80,70,55,0.6)'
  bg.font = `italic ${fT * 0.72}px Georgia,"Times New Roman",serif`
  bg.fillText('2019-6-18', w - pad, Math.max(fT * 1.8, 40) + fT * 1.1)

  // ── ANDREW PRAHLOW: bottom center, small ──
  bg.fillStyle = 'rgba(70,60,45,0.55)'
  bg.font = `italic ${fS}px "Segoe Script","Apple Chancery","Comic Sans MS",cursive`
  bg.textAlign = 'center'
  bg.fillText('ANDREW PRAHLOW', cx, h - Math.max(fS * 1.2, 16))

  bg.textAlign = 'start'
}
