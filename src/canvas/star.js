/**
 * Layer 2 — Audio-reactive 3D wireframe star
 *
 * High-density triangulated wireframe sphere.
 * Every vertex displaces along its normal using multi-octave 3D Simplex
 * fractal noise — organic, non-repeating, mountain-like deformation.
 *
 * Audio mapping:
 *   bass (low freq)   → overall sphere scale/expansion
 *   mid  (mid-high)   → noise displacement amplitude
 *   volume            → subtle additional scaling
 *
 * Camera: fixed ~45° low-angle perspective (camera below star, looking up).
 */

const SR = 55        // base sphere radius (scaled up)
const NL = 44        // latitude segments
const NO = 64        // longitude segments
const FL = 420       // perspective focal length

let flatVerts = []       // { x, y, z, nx, ny, nz } — position + unit normal
let sphereEdges = []     // [idx1, idx2] pairs

/* ===================================================================
   3D SIMPLEX NOISE — compact, correct implementation
   =================================================================== */

// Permutation table (doubled to avoid modulo in inner loop)
const PERM = new Uint8Array([
  151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,
  142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,
  203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,
  74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,
  220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,
  132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,
  186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,
  59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,
  70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,
  178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,
  241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,
  176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,
  128,195,78,66,215,61,156,180,
  // Duplicate for overflow-free indexing
  151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,
  142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,
  203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,
  74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,
  220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,
  132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,
  186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,
  59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,
  70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,
  178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,
  241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,
  176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,
  128,195,78,66,215,61,156,180,
])

// 12 gradient directions for 3D simplex
const GRAD3 = [
  [1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],
  [1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],
  [0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1],
]

/**
 * 3D Simplex noise — returns value in roughly [-1, 1].
 */
function simplex3D(x, y, z) {
  const F3 = 1 / 3
  const G3 = 1 / 6

  // Skew input space to determine which simplex cell we're in
  const s = (x + y + z) * F3
  const i = Math.floor(x + s)
  const j = Math.floor(y + s)
  const k = Math.floor(z + s)

  const t = (i + j + k) * G3
  const X0 = i - t
  const Y0 = j - t
  const Z0 = k - t
  const x0 = x - X0
  const y0 = y - Y0
  const z0 = z - Z0

  // Determine which of the 6 simplices we're in
  let i1, j1, k1, i2, j2, k2
  if (x0 >= y0) {
    if (y0 >= z0)      { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0 }
    else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1 }
    else               { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1 }
  } else {
    if (y0 < z0)       { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1 }
    else if (x0 < z0)  { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1 }
    else               { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0 }
  }

  // Offsets for the four corners
  const x1 = x0 - i1 + G3
  const y1 = y0 - j1 + G3
  const z1 = z0 - k1 + G3
  const x2 = x0 - i2 + 2 * G3
  const y2 = y0 - j2 + 2 * G3
  const z2 = z0 - k2 + 2 * G3
  const x3 = x0 - 1 + 3 * G3
  const y3 = y0 - 1 + 3 * G3
  const z3 = z0 - 1 + 3 * G3

  // Hash lookup
  const ii = i & 255
  const jj = j & 255
  const kk = k & 255

  let n = 0

  // Corner 0
  let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0
  if (t0 > 0) {
    t0 *= t0
    const gi = PERM[ii + PERM[jj + PERM[kk]]] % 12
    n += t0 * t0 * (GRAD3[gi][0] * x0 + GRAD3[gi][1] * y0 + GRAD3[gi][2] * z0)
  }

  // Corner 1
  let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1
  if (t1 > 0) {
    t1 *= t1
    const gi = PERM[ii + i1 + PERM[jj + j1 + PERM[kk + k1]]] % 12
    n += t1 * t1 * (GRAD3[gi][0] * x1 + GRAD3[gi][1] * y1 + GRAD3[gi][2] * z1)
  }

  // Corner 2
  let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2
  if (t2 > 0) {
    t2 *= t2
    const gi = PERM[ii + i2 + PERM[jj + j2 + PERM[kk + k2]]] % 12
    n += t2 * t2 * (GRAD3[gi][0] * x2 + GRAD3[gi][1] * y2 + GRAD3[gi][2] * z2)
  }

  // Corner 3
  let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3
  if (t3 > 0) {
    t3 *= t3
    const gi = PERM[ii + 1 + PERM[jj + 1 + PERM[kk + 1]]] % 12
    n += t3 * t3 * (GRAD3[gi][0] * x3 + GRAD3[gi][1] * y3 + GRAD3[gi][2] * z3)
  }

  // Scale to roughly [-1, 1]
  return 32 * n
}

/**
 * Fractal Brownian Motion — layered simplex noise.
 * @param {number} octaves - number of noise layers (typically 4–6)
 * @param {number} lacunarity - frequency multiplier per octave (typically ~2.0)
 * @param {number} gain - amplitude multiplier per octave (typically ~0.5)
 */
function fbm(x, y, z, octaves, lacunarity, gain) {
  let value = 0
  let amplitude = 1
  let frequency = 1
  let maxValue = 0

  for (let i = 0; i < octaves; i++) {
    value += amplitude * simplex3D(x * frequency, y * frequency, z * frequency)
    maxValue += amplitude
    amplitude *= gain
    frequency *= lacunarity
  }

  return value / maxValue
}

/* ===================================================================
   GEOMETRY GENERATION — called once at startup
   =================================================================== */

export function buildGeometry() {
  flatVerts = []
  sphereEdges = []

  const sv = []
  for (let i = 0; i <= NL; i++) {
    sv[i] = []
    const lat = -Math.PI / 2 + (Math.PI * i) / NL
    for (let j = 0; j < NO; j++) {
      const lon = (2 * Math.PI * j) / NO
      const x = SR * Math.cos(lat) * Math.cos(lon)
      const y = SR * Math.sin(lat)
      const z = SR * Math.cos(lat) * Math.sin(lon)
      const r = Math.sqrt(x * x + y * y + z * z)
      sv[i][j] = { x, y, z, nx: x / r, ny: y / r, nz: z / r }
      flatVerts.push(sv[i][j])
    }
  }

  const idx = (i, j) => i * NO + (j % NO)

  for (let i = 0; i <= NL; i++) {
    for (let j = 0; j < NO; j++) {
      // Horizontal edge (same latitude)
      sphereEdges.push([idx(i, j), idx(i, (j + 1) % NO)])

      if (i < NL) {
        // Vertical edge (next latitude)
        sphereEdges.push([idx(i, j), idx(i + 1, j)])

        // Diagonal edge → triangulated mesh
        sphereEdges.push([idx(i, j), idx(i + 1, (j + 1) % NO)])
      }
    }
  }
}

/* ===================================================================
   3D MATH HELPERS
   =================================================================== */

function rotY(v, a) {
  const c = Math.cos(a), s = Math.sin(a)
  return { x: v.x * c - v.z * s, y: v.y, z: v.x * s + v.z * c }
}

function rotX(v, a) {
  const c = Math.cos(a), s = Math.sin(a)
  return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c }
}

function project(v, cx, cy) {
  const sz = FL / (FL + v.z)
  return { x: v.x * sz + cx, y: v.y * sz + cy }
}

/* ===================================================================
   RENDER — called each frame by Layer 2
   =================================================================== */

export function draw(ctx, cx, cy, scl, elapsed, audioActive, volume, bass, mid) {
  // ── Camera: fixed ~45° low-angle perspective ──
  const RY = elapsed * 0.15
  const RX = 0.78 + Math.sin(elapsed * 0.08) * 0.03

  // ── Star scale: bass (low freq) controls overall expansion ──
  let ss
  if (audioActive && volume > 0.003) {
    ss = 0.82 + bass * 0.40 + volume * 0.12
  } else {
    ss = 0.85 + Math.sin(elapsed * 1.3) * 0.06 + Math.sin(elapsed * 2.1) * 0.03
  }
  ss = Math.max(0.72, Math.min(1.5, ss))

  const starCY = cy - scl * 20

  // ── Noise amplitude: mid-high frequencies control displacement strength ──
  const noiseAmp = 4.0 + mid * 28.0 + bass * 8.0

  // Base spatial frequency — lower = broader noise features
  const baseFreq = 0.035

  // Slow time drift — noise field flows across the sphere surface
  const driftX = elapsed * 0.06
  const driftY = elapsed * 0.08
  const driftZ = elapsed * 0.05

  // ── Project all vertices with per-vertex fBm displacement ──
  const proj = flatVerts.map((v) => {
    // Sample 3D simplex fBm at this vertex's position + time drift
    const nx = v.x * baseFreq + driftX
    const ny = v.y * baseFreq + driftY
    const nz = v.z * baseFreq + driftZ

    // 5 octaves fBm → raw value in roughly [-1, 1]
    const raw = fbm(nx, ny, nz, 5, 2.0, 0.5)

    // Remap from [-1, 1] → [0, 1]: only outward displacement
    // noise=-1 → 0 (base sphere surface intact)
    // noise=+1 → 1 (full peak)
    const normalized = (raw + 1) * 0.5

    // Power shaping: >1 sharpens peaks so protrusions are more defined
    // while keeping valleys wide and smooth at the base sphere level
    const shaped = Math.pow(normalized, 1.5)

    const displ = shaped * noiseAmp

    // Radius never goes below SR — base sphere stays spherical
    const rad = SR + displ

    let t = {
      x: v.nx * rad * ss,
      y: v.ny * rad * ss,
      z: v.nz * rad * ss,
    }
    t = rotY(t, RY)
    t = rotX(t, RX)
    return project(t, cx, starCY)
  })

  // ── Draw triangulated wireframe ──
  ctx.strokeStyle = 'rgba(195,60,30,0.48)'
  ctx.lineWidth = Math.max(0.45, scl * 0.6)
  ctx.beginPath()
  for (const [i1, i2] of sphereEdges) {
    const p1 = proj[i1], p2 = proj[i2]
    if (!p1 || !p2) continue
    ctx.moveTo(p1.x, p1.y)
    ctx.lineTo(p2.x, p2.y)
  }
  ctx.stroke()

  // ── Core glow ──
  const glowR = SR * ss * 0.45
  const cg = ctx.createRadialGradient(cx, starCY, 0, cx, starCY, glowR)
  cg.addColorStop(0, 'rgba(255,180,100,0.22)')
  cg.addColorStop(0.5, 'rgba(220,100,40,0.08)')
  cg.addColorStop(1, 'rgba(200,50,20,0)')
  ctx.fillStyle = cg
  ctx.beginPath()
  ctx.arc(cx, starCY, glowR, 0, Math.PI * 2)
  ctx.fill()
}
