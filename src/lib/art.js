// Illustrated craft art (SVG strings) used when a product/post has no uploaded photo. Static, local and never broken.
// Real photographs uploaded by artisans always take priority over these illustrations.
import { hash } from './format'

const PALETTES = [
  ['#F4E3CB', '#E8C79C', '#783D2D', '#C18A4A', '#344B3A', '#2F5D7C'],
  ['#E1E9E0', '#B9CDBC', '#344B3A', '#C18A4A', '#783D2D', '#E9D8BE'],
  ['#F8E7D6', '#E5B58F', '#2F5D7C', '#C18A4A', '#783D2D', '#F7F0E5'],
  ['#F0DAD1', '#D9A999', '#783D2D', '#E9D8BE', '#344B3A', '#C18A4A'],
  ['#F3E8D0', '#DEC48E', '#344B3A', '#783D2D', '#C18A4A', '#F7F0E5'],
  ['#E7DDEB', '#C7B4CE', '#5B3A6B', '#C18A4A', '#783D2D', '#F7F0E5'],
]

export const ART_FOR_CATEGORY = {
  'pottery-ceramics': 'pot', 'handloom-textiles': 'cloth', 'wooden-handicrafts': 'wood', 'handmade-jewellery': 'jewel',
  'paintings-artwork': 'painting', 'metal-crafts': 'lamp', 'bamboo-cane': 'basket', 'home-decor': 'mirror',
  'traditional-clothing': 'dupatta', 'leather-crafts': 'shoe', 'handmade-accessories': 'bag', 'eco-friendly': 'bottle',
  pottery: 'pot', textile: 'cloth', wood: 'wood', metal: 'lamp', bamboo: 'basket',
}

const dots = (cx, cy, r, n, rad, fill) =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `<circle cx="${(cx + Math.cos(a) * rad).toFixed(1)}" cy="${(cy + Math.sin(a) * rad).toFixed(1)}" r="${r}" fill="${fill}"/>` }).join('')

const flower = (x, y, s, petal, core) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-9" rx="5" ry="9" fill="${petal}" transform="rotate(${r})"/>`).join('')}<circle r="4.5" fill="${core}"/></g>`

const SHAPES = {
  pot: (p, id) => `
    <ellipse cx="200" cy="348" rx="105" ry="14" fill="rgba(60,30,20,.16)"/>
    <defs><clipPath id="c${id}"><path d="M152 112h96l-4 30c64 26 70 86 62 128-8 48-52 74-106 74s-98-26-106-74c-8-42-2-102 62-128z"/></clipPath></defs>
    <path d="M152 112h96l-4 30c64 26 70 86 62 128-8 48-52 74-106 74s-98-26-106-74c-8-42-2-102 62-128z" fill="${p[2]}"/>
    <g clip-path="url(#c${id})">
      <rect x="80" y="150" width="240" height="22" fill="${p[3]}"/><rect x="80" y="296" width="240" height="22" fill="${p[3]}"/>
      <rect x="80" y="176" width="240" height="116" fill="${p[5]}"/>
      ${[110, 160, 210, 260, 310].map((x, i) => flower(x, 234 + (i % 2 ? 14 : -10), 1.25, i % 2 ? p[3] : p[0], p[2])).join('')}
      <path d="M95 234c40-24 70 24 110 0s70 24 110 0" stroke="${p[4]}" stroke-width="3" fill="none"/>
      <ellipse cx="160" cy="215" rx="16" ry="70" fill="rgba(255,255,255,.14)"/>
    </g>
    <ellipse cx="200" cy="112" rx="50" ry="10" fill="${p[3]}"/><ellipse cx="200" cy="112" rx="38" ry="6" fill="${p[2]}"/>`,

  cloth: (p, id) => `
    <ellipse cx="200" cy="350" rx="120" ry="12" fill="rgba(60,30,20,.14)"/>
    <defs><clipPath id="c${id}"><path d="M70 110l260-10 12 230-270 10z"/></clipPath></defs>
    <path d="M70 110l260-10 12 230-270 10z" fill="${p[2]}"/>
    <g clip-path="url(#c${id})">
      <rect x="40" y="100" width="330" height="38" fill="${p[3]}"/><rect x="40" y="300" width="330" height="40" fill="${p[3]}"/>
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${60 + i * 34}" y="140" width="14" height="160" fill="${i % 2 ? p[5] : p[4]}" opacity=".9"/>`).join('')}
      ${Array.from({ length: 8 }, (_, i) => flower(78 + i * 38, 119, .7, p[0], p[2])).join('')}
      ${Array.from({ length: 8 }, (_, i) => flower(86 + i * 38, 320, .7, p[0], p[2])).join('')}
      <path d="M70 200l270-14v30l-270 14z" fill="rgba(0,0,0,.10)"/><path d="M70 260l272-12v14l-272 12z" fill="rgba(255,255,255,.13)"/>
    </g>`,

  wood: (p) => `
    <ellipse cx="200" cy="350" rx="90" ry="12" fill="rgba(60,30,20,.16)"/>
    <rect x="146" y="300" width="108" height="46" rx="22" fill="${p[4]}"/>
    <rect x="156" y="262" width="88" height="48" rx="22" fill="${p[2]}"/>
    <rect x="148" y="224" width="104" height="46" rx="22" fill="${p[3]}"/>
    <rect x="158" y="186" width="84" height="46" rx="22" fill="${p[5]}"/>
    <circle cx="200" cy="140" r="50" fill="${p[2]}"/>
    <circle cx="200" cy="140" r="34" fill="${p[3]}"/><circle cx="200" cy="140" r="18" fill="${p[4]}"/><circle cx="200" cy="140" r="6" fill="${p[0]}"/>
    ${[318, 280, 242, 204].map((y) => `<rect x="150" y="${y}" width="100" height="6" fill="rgba(255,255,255,.22)"/>`).join('')}
    <ellipse cx="172" cy="120" rx="10" ry="18" fill="rgba(255,255,255,.2)" transform="rotate(-25 172 120)"/>`,

  jewel: (p) => `
    <path d="M70 90C70 250 330 250 330 90" fill="none" stroke="${p[3]}" stroke-width="5" stroke-linecap="round"/>
    ${Array.from({ length: 15 }, (_, i) => { const t = (i + 0.5) / 15, x = 70 + 260 * t, y = 90 + 4 * 190 * t * (1 - t) * 0.84 + 0; return `<circle cx="${x.toFixed(1)}" cy="${(y + 6).toFixed(1)}" r="${i % 3 === 1 ? 11 : 8}" fill="${[p[2], p[3], p[4], p[5]][i % 4]}"/>` }).join('')}
    <path d="M200 196l22 30-22 54-22-54z" fill="${p[3]}"/><path d="M200 206l12 20-12 34-12-34z" fill="${p[2]}"/><circle cx="200" cy="224" r="5" fill="${p[0]}"/>
    <ellipse cx="200" cy="352" rx="100" ry="10" fill="rgba(60,30,20,.12)"/>`,

  painting: (p) => `
    <rect x="60" y="60" width="280" height="280" rx="8" fill="${p[3]}"/>
    <rect x="76" y="76" width="248" height="248" rx="4" fill="${p[2]}"/>
    <rect x="88" y="88" width="224" height="224" fill="${p[5]}"/>
    <circle cx="200" cy="170" r="70" fill="${p[3]}" opacity=".35"/>
    ${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<line x1="${200 + Math.cos(a) * 62}" y1="${170 + Math.sin(a) * 62}" x2="${200 + Math.cos(a) * 84}" y2="${170 + Math.sin(a) * 84}" stroke="${p[3]}" stroke-width="3"/>` }).join('')}
    <circle cx="200" cy="150" r="24" fill="${p[2]}"/><circle cx="200" cy="150" r="14" fill="${p[0]}"/>
    <path d="M168 188c0 50 64 50 64 0z" fill="${p[4]}"/><path d="M130 280c30-30 110-30 140 0v30H130z" fill="${p[4]}"/>
    ${[110, 160, 240, 290].map((x) => flower(x, 296, .8, p[3], p[2])).join('')}`,

  lamp: (p) => `
    <ellipse cx="200" cy="352" rx="92" ry="12" fill="rgba(60,30,20,.16)"/>
    <path d="M200 70c18 26 22 44 0 62-22-18-18-36 0-62z" fill="${p[3]}"/><path d="M200 90c8 14 9 24 0 34-9-10-8-20 0-34z" fill="${p[0]}"/>
    <path d="M110 160h180c0 34-40 52-90 52s-90-18-90-52z" fill="${p[2]}"/><rect x="104" y="150" width="192" height="14" rx="7" fill="${p[3]}"/>
    <rect x="190" y="210" width="20" height="60" fill="${p[3]}"/><circle cx="200" cy="244" r="14" fill="${p[2]}"/>
    <path d="M130 340c0-40 30-70 70-70s70 30 70 70z" fill="${p[2]}"/><rect x="120" y="332" width="160" height="14" rx="7" fill="${p[3]}"/>
    ${[140, 170, 200, 230, 260].map((x) => `<circle cx="${x}" cy="178" r="5" fill="${p[0]}"/>`).join('')}`,

  basket: (p, id) => `
    <ellipse cx="200" cy="350" rx="110" ry="13" fill="rgba(60,30,20,.16)"/>
    <path d="M110 140C110 40 290 40 290 140" fill="none" stroke="${p[2]}" stroke-width="12" stroke-linecap="round"/>
    <defs><clipPath id="c${id}"><path d="M80 140h240l-26 190c-2 12-12 18-24 18H130c-12 0-22-6-24-18z"/></clipPath></defs>
    <path d="M80 140h240l-26 190c-2 12-12 18-24 18H130c-12 0-22-6-24-18z" fill="${p[3]}"/>
    <g clip-path="url(#c${id})" stroke="${p[2]}" stroke-width="9" opacity=".85">
      ${Array.from({ length: 14 }, (_, i) => `<line x1="${60 + i * 24}" y1="130" x2="${i * 24 - 40}" y2="360"/><line x1="${i * 24 - 40}" y1="130" x2="${60 + i * 24}" y2="360"/>`).join('')}
    </g>
    <rect x="76" y="130" width="248" height="24" rx="12" fill="${p[4]}"/>`,

  mirror: (p) => `
    <ellipse cx="200" cy="352" rx="90" ry="10" fill="rgba(60,30,20,.14)"/>
    ${dots(200, 200, 15, 16, 132, p[3])}
    <circle cx="200" cy="200" r="132" fill="${p[2]}"/><circle cx="200" cy="200" r="104" fill="${p[3]}"/>
    <circle cx="200" cy="200" r="94" fill="${p[5]}"/>
    <path d="M150 140c30-30 90-30 110 10" stroke="rgba(255,255,255,.7)" stroke-width="10" stroke-linecap="round" fill="none"/>
    ${dots(200, 200, 4, 24, 116, p[0])}`,

  dupatta: (p, id) => `
    <ellipse cx="200" cy="352" rx="110" ry="11" fill="rgba(60,30,20,.14)"/>
    <defs><clipPath id="c${id}"><path d="M90 60C150 90 250 30 310 60L336 340C270 372 130 312 64 340z"/></clipPath></defs>
    <path d="M90 60C150 90 250 30 310 60L336 340C270 372 130 312 64 340z" fill="${p[2]}"/>
    <g clip-path="url(#c${id})">
      ${Array.from({ length: 7 }, (_, r) => Array.from({ length: 8 }, (_, c) => `<circle cx="${96 + c * 30 + (r % 2) * 15}" cy="${100 + r * 36}" r="5" fill="${r % 2 ? p[3] : p[0]}"/>`).join('')).join('')}
      <rect x="40" y="40" width="340" height="26" fill="${p[3]}" transform="rotate(4 200 53)"/><rect x="40" y="318" width="340" height="36" fill="${p[3]}" transform="rotate(-9 200 336)"/>
      <path d="M60 180c90 30 190-20 290 10" stroke="rgba(255,255,255,.18)" stroke-width="22" fill="none"/>
    </g>`,

  shoe: (p) => `
    <ellipse cx="200" cy="330" rx="130" ry="14" fill="rgba(60,30,20,.16)"/>
    <path d="M70 300c0-70 20-120 80-130 30-4 60 6 90 40 40 20 90 24 100 56 6 26-10 40-40 40H100c-20 0-30-4-30-6z" fill="${p[2]}"/>
    <path d="M300 266c30 8 30 36 0 40" fill="${p[3]}"/>
    <path d="M70 300c10 14 20 18 40 18h160c20 0 36-8 40-18z" fill="${p[4]}"/>
    <path d="M150 170c-4 40 4 70 40 90" fill="none" stroke="${p[3]}" stroke-width="6"/>
    ${[160, 190, 220, 250].map((x, i) => flower(x, 262 + (i % 2) * 4, .6, p[3], p[0])).join('')}`,

  bag: (p) => `
    <ellipse cx="200" cy="350" rx="95" ry="11" fill="rgba(60,30,20,.16)"/>
    <path d="M120 130c-40 60-60 130-30 190 14 24 50 30 110 30s96-6 110-30c30-60 10-130-30-190z" fill="${p[2]}"/>
    <path d="M120 130c20 14 40 20 80 20s60-6 80-20c-12-24-30-40-80-40s-68 16-80 40z" fill="${p[3]}"/>
    <path d="M160 100c4-30 20-50 40-50s36 20 40 50" fill="none" stroke="${p[3]}" stroke-width="7" stroke-linecap="round"/>
    ${[[160, 220], [240, 220], [200, 270], [160, 300], [240, 300], [200, 190]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${p[0]}"/><circle cx="${x}" cy="${y}" r="7" fill="${p[5]}"/>`).join('')}
    <line x1="200" y1="350" x2="200" y2="378" stroke="${p[3]}" stroke-width="5"/><circle cx="200" cy="384" r="9" fill="${p[3]}"/>`,

  bottle: (p) => `
    <ellipse cx="200" cy="352" rx="84" ry="11" fill="rgba(60,30,20,.16)"/>
    <path d="M178 70h44v50c0 18 52 40 52 110 0 62-26 114-74 114s-74-52-74-114c0-70 52-92 52-110z" fill="${p[2]}"/>
    <rect x="172" y="56" width="56" height="22" rx="10" fill="${p[4]}"/>
    <path d="M160 250c20-16 60-16 80 0" stroke="${p[3]}" stroke-width="6" fill="none"/>
    <path d="M200 300c-26-4-36-26-30-48 24 6 38 24 30 48z" fill="${p[4]}"/><path d="M200 300c10-20 24-30 44-34-2 22-18 34-44 34z" fill="${p[3]}"/>
    <ellipse cx="164" cy="220" rx="10" ry="46" fill="rgba(255,255,255,.14)"/>`,
}

export function artSvg(kind = 'pot', seed = '') {
  const h = hash(seed || kind)
  const p = PALETTES[h % PALETTES.length]
  const id = (h % 99999).toString(36)
  const shape = (SHAPES[kind] || SHAPES.pot)(p, id)
  const dotsBg = Array.from({ length: 6 }, (_, i) => flower(40 + ((h >> i) % 320), 40 + ((h >> (i + 3)) % 300), 0.9, p[2], p[3]).replace('<g ', '<g opacity=".07" ')).join('')
  return `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g${id})"/>${dotsBg}${shape}`
}
