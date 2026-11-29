import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const OUT_DIR = path.resolve('assets/art/train_wide/layers')
fs.mkdirSync(OUT_DIR, { recursive: true })

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
  CRC_TABLE[n] = c >>> 0
}
function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const t = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0)
  return Buffer.concat([len, t, data, crc])
}
function encodePng(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4)
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

function renderGrid(grid, palette, scale = 3) {
  const gh = grid.length
  const gw = grid[0].length
  const w = gw * scale
  const h = gh * scale
  const rgba = Buffer.alloc(w * h * 4)
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const hex = palette[grid[gy][gx]]
      if (!hex) continue
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const i = ((gy * scale + sy) * w + (gx * scale + sx)) * 4
          rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = 255
        }
      }
    }
  }
  return encodePng(w, h, rgba)
}

const arrowPalette = {
  '#': '#141010',
  'Y': '#f5d27a',
  'H': '#fff4cc',
}

const arrowRight = [
  '....#...',
  '....##..',
  '.####Y#.',
  '.#HHHYH#',
  '.#YYYYY#',
  '.####Y#.',
  '....##..',
  '....#...',
]
const arrowLeft = arrowRight.map((row) => [...row].reverse().join(''))

const ticketGrid = [
  '........',
  '.######.',
  '#PPPPPP#',
  '.#P##PP#',
  '.#PPPPP#',
  '#P###PP#',
  '.######.',
  '........',
]
const ticketPalette = {
  '#': '#1a120c',
  'P': '#f0dfba',
}

fs.writeFileSync(path.join(OUT_DIR, 'ui_arrow_left.png'), renderGrid(arrowLeft, arrowPalette, 3))
fs.writeFileSync(path.join(OUT_DIR, 'ui_arrow_right.png'), renderGrid(arrowRight, arrowPalette, 3))
fs.writeFileSync(path.join(OUT_DIR, 'ui_ticket.png'), renderGrid(ticketGrid, ticketPalette, 3))
console.log('Generated ui_arrow_left.png, ui_arrow_right.png, ui_ticket.png (24x24)')