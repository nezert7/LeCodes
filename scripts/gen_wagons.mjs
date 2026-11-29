import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const OUT_DIR = path.resolve('assets/art/train_wide/layers')
fs.mkdirSync(OUT_DIR, { recursive: true })

// --- Минимальный чистый PNG-кодер (RGBA8) ---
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
function makeChunk(type, data) {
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
  ihdr[9] = 6 // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4)
  }
  const idat = zlib.deflateSync(raw, { level: 9 })
  return Buffer.concat([sig, makeChunk('IHDR', ihdr), makeChunk('IDAT', idat), makeChunk('IEND', Buffer.alloc(0))])
}

function hexToRgb(hex) {
  const s = hex.startsWith('#') ? hex.slice(1) : hex
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
  ]
}

class PixelCanvas {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.data = Buffer.alloc(w * h * 4)
  }
  px(x, y, hex, alpha = 1) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = (y * this.w + x) * 4
    if (alpha <= 0) {
      this.data[i] = this.data[i + 1] = this.data[i + 2] = this.data[i + 3] = 0
      return
    }
    const [sr, sg, sb] = hexToRgb(hex)
    if (alpha >= 0.999) {
      this.data[i] = sr
      this.data[i + 1] = sg
      this.data[i + 2] = sb
      this.data[i + 3] = 255
      return
    }
    const da = this.data[i + 3] / 255
    const outA = alpha + da * (1 - alpha)
    if (outA <= 0) return
    this.data[i] = Math.round((sr * alpha + this.data[i] * da * (1 - alpha)) / outA)
    this.data[i + 1] = Math.round((sg * alpha + this.data[i + 1] * da * (1 - alpha)) / outA)
    this.data[i + 2] = Math.round((sb * alpha + this.data[i + 2] * da * (1 - alpha)) / outA)
    this.data[i + 3] = Math.round(outA * 255)
  }
  rect(x, y, w, h, hex, alpha = 1) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.px(xx, yy, hex, alpha)
    }
  }
  clearRect(x, y, w, h) {
    this.rect(x, y, w, h, '#000000', 0)
  }
  box(x, y, w, h, fill, border = '#14131a') {
    this.rect(x, y, w, h, border)
    if (w > 2 && h > 2) this.rect(x + 1, y + 1, w - 2, h - 2, fill)
  }
  hline(x, y, len, hex, alpha = 1) {
    this.rect(x, y, len, 1, hex, alpha)
  }
  vline(x, y, len, hex, alpha = 1) {
    this.rect(x, y, 1, len, hex, alpha)
  }
  circle(cx, cy, r, hex, alpha = 1) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.25) this.px(x, y, hex, alpha)
      }
    }
  }
  ring(cx, cy, r, hex, alpha = 1) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const d = Math.hypot(x - cx, y - cy)
        if (d <= r + 0.35 && d >= r - 0.85) this.px(x, y, hex, alpha)
      }
    }
  }
  save(filename) {
    fs.writeFileSync(path.join(OUT_DIR, filename), encodePng(this.w, this.h, this.data))
  }
}

// --- Общий каркас вагона 176×83 (идентичен dining_car.png и 0_car_shell.png) ---
function drawCarShell(c, theme) {
  const {
    roofTop, roofMid, roofDark,
    trimMain, trimLight, rivet,
    stripe, chassis, chassisHi,
    wallMain, wallAlt, wallDark,
    wainscot, wainscotPanel, wainscotHi,
    railColor, floorColor, carpet, carpetDot,
  } = theme

  // Крыша (y = 0..9)
  c.hline(4, 0, 168, '#121318')
  c.px(3, 1, '#121318'); c.px(172, 1, '#121318')
  c.hline(4, 1, 168, roofTop)
  c.px(2, 2, '#121318'); c.px(173, 2, '#121318')
  c.hline(3, 2, 170, roofTop)
  c.px(1, 3, '#121318'); c.px(174, 3, '#121318')
  c.rect(2, 3, 172, 3, roofMid)
  c.vline(1, 4, 4, '#121318'); c.vline(174, 4, 4, '#121318')
  c.rect(2, 6, 172, 2, roofDark)
  c.hline(0, 8, 176, '#121318')

  // 3 вентилятора на крыше
  for (const vx of [31, 82, 133]) {
    c.box(vx, 2, 12, 4, roofMid, '#121318')
    c.hline(vx + 1, 3, 10, roofTop)
  }

  // Карниз и боковые стойки с заклёпками
  c.hline(1, 9, 174, trimMain)
  c.hline(1, 10, 174, '#121318')
  c.vline(0, 8, 62, '#121318')
  c.vline(175, 8, 62, '#121318')
  c.rect(1, 9, 3, 59, trimMain)
  c.rect(172, 9, 3, 59, trimMain)
  c.vline(2, 11, 56, trimLight)
  c.vline(173, 11, 56, trimLight)
  c.vline(4, 10, 58, '#121318')
  c.vline(171, 10, 58, '#121318')
  for (let ry = 14; ry <= 62; ry += 8) {
    c.px(2, ry, rivet)
    c.px(173, ry, rivet)
  }

  // Внутренняя стена (x = 5..170, y = 11..66)
  c.rect(5, 11, 166, 36, wallMain)
  for (let x = 5; x < 171; x += 6) {
    c.vline(x, 11, 36, wallAlt)
  }
  c.rect(5, 11, 166, 2, wallDark)
  c.hline(5, 13, 166, wainscotHi)

  // Нижняя деревянная/стальная обшивка (y = 47..62)
  c.hline(5, 47, 166, railColor)
  c.hline(5, 48, 166, '#1a1514')
  c.rect(5, 49, 166, 13, wainscot)
  for (let px = 8; px <= 156; px += 18) {
    c.box(px, 51, 14, 9, wainscotPanel, wallDark)
    c.hline(px + 1, 52, 12, wainscotHi, 0.35)
  }

  // Пол и ковровая дорожка (y = 62..66)
  c.rect(5, 62, 166, 5, floorColor)
  c.hline(5, 62, 166, '#141112')
  if (carpet) {
    c.rect(18, 63, 140, 3, carpet)
    for (let x = 22; x < 155; x += 6) c.px(x, 64, carpetDot)
  }

  // Нижняя рама + жёлтая полоса + подвагонный ящик (y = 67..79)
  c.hline(0, 67, 176, '#121318')
  c.hline(1, 68, 174, stripe)
  c.hline(0, 69, 176, '#121318')
  c.rect(6, 70, 164, 3, chassis)
  c.hline(6, 70, 164, chassisHi)
  c.hline(6, 73, 164, '#121318')

  // Центральный подвагонный ящик (x = 66..109, y = 73..79), слева и справа прозрачно под колёса!
  c.box(66, 73, 44, 7, chassis, '#121318')
  for (let bx = 70; bx <= 100; bx += 9) {
    c.rect(bx, 75, 6, 3, chassisHi)
  }
}

// Прозрачное окно с рамой, переплётом, занавесками и мягким бликом
function drawWindow(c, x, y, w, h, opts = {}) {
  const {
    frame = '#d9b456',
    frameIn = '#3d281a',
    curtain = '#c26942',
    curtainDark = '#873e28',
    sill = '#1c1514',
    bars = false,
    opaqueFill = null,
  } = opts

  // Прорезаем прозрачность (или закрываем шторой для хвостового вагона)
  if (opaqueFill) {
    c.rect(x + 2, y + 2, w - 4, h - 4, opaqueFill)
  } else {
    c.clearRect(x + 2, y + 2, w - 4, h - 4)
  }

  // Внешняя и внутренняя рама
  c.rect(x, y, w, 1, '#121318')
  c.rect(x, y + h - 1, w, 1, '#121318')
  c.rect(x, y, 1, h, '#121318')
  c.rect(x + w - 1, y, 1, h, '#121318')

  c.rect(x + 1, y + 1, w - 2, 1, frame)
  c.rect(x + 1, y + h - 2, w - 2, 1, frame)
  c.rect(x + 1, y + 1, 1, h - 2, frame)
  c.rect(x + w - 2, y + 1, 1, h - 2, frame)

  // Переплёт
  const midX = x + Math.floor(w / 2)
  c.vline(midX, y + 2, h - 4, frameIn)
  if (bars) {
    c.vline(x + Math.floor(w / 3), y + 2, h - 4, frameIn)
    c.vline(x + Math.floor((2 * w) / 3), y + 2, h - 4, frameIn)
    c.hline(x + 2, y + Math.floor(h / 2), w - 4, frameIn)
  }

  // Занавески по бокам (если заданы)
  if (curtain) {
    for (let row = 0; row < h - 5; row++) {
      const cw = row < 5 ? 5 : row < 12 ? 4 : 3
      c.rect(x + 2, y + 2 + row, cw, 1, curtain)
      c.px(x + 2 + cw - 1, y + 2 + row, curtainDark)
      c.rect(x + w - 2 - cw, y + 2 + row, cw, 1, curtain)
      c.px(x + w - 2 - cw, y + 2 + row, curtainDark)
    }
  }

  // Лёгкий диагональный блик на стекле (полупрозрачный, фон виден!)
  if (!opaqueFill) {
    for (let k = 0; k < 5; k++) {
      c.px(x + 6 + k, y + 9 - k, '#ffffff', 0.16)
      c.px(x + 7 + k, y + 10 - k, '#ffffff', 0.12)
    }
  }

  // Подоконник
  c.rect(x - 1, y + h, w + 2, 2, sill)
}

function drawWallLamp(c, cx, y, shade = '#ffe182', glow = '#ffcf6e', radius = 11) {
  c.circle(cx, y + 2, radius, glow, 0.08)
  c.circle(cx, y + 2, Math.floor(radius * 0.6), glow, 0.14)
  c.box(cx - 3, y, 7, 4, shade, '#171312')
  c.hline(cx - 2, y + 1, 5, '#fff6cc')
  c.vline(cx, y + 4, 3, '#c79e4a')
}

// =========================================================================
// 1. ХВОСТОВОЙ ВАГОН (tail_car.png) — закрытый вагон с красным фонарём
// =========================================================================
function buildTailCar() {
  const c = new PixelCanvas(176, 83)
  drawCarShell(c, {
    roofTop: '#364d47', roofMid: '#263834', roofDark: '#1b2926',
    trimMain: '#284539', trimLight: '#34594a', rivet: '#c4a454',
    stripe: '#c9a94f', chassis: '#181a24', chassisHi: '#282c3b',
    wallMain: '#243a31', wallAlt: '#1f332b', wallDark: '#16241f',
    wainscot: '#1f332b', wainscotPanel: '#192922', wainscotHi: '#345446',
    railColor: '#a38945', floorColor: '#18241f', carpet: null, carpetDot: null,
  })

  // 4 глухих/зашторенных окна (тусклый приглушённый янтарь внутри)
  for (const wx of [18, 56, 96, 134]) {
    drawWindow(c, wx, 18, 24, 24, {
      frame: '#a38643',
      frameIn: '#261e1a',
      curtain: '#4a2e2a',
      curtainDark: '#2e1b19',
      sill: '#141a18',
      opaqueFill: '#3b2e26',
    })
    // Тёплый отсвет за шторой
    c.rect(wx + 7, 23, 10, 14, '#7a5837', 0.45)
    c.vline(wx + 12, 20, 20, '#241b16')
  }

  // Красный хвостовой фонарь слева
  c.circle(3, 44, 9, '#ff3333', 0.14)
  c.circle(3, 44, 5, '#ff3333', 0.28)
  c.box(0, 41, 5, 6, '#e63232', '#121318')
  c.rect(1, 42, 2, 3, '#ff9999')

  c.save('tail_car.png')
  return c
}

// =========================================================================
// 2. КОРИДОР ВАГОНА (corridor_car.png) — Сцена 1B
// =========================================================================
function buildCorridorCar() {
  const c = new PixelCanvas(176, 83)
  drawCarShell(c, {
    roofTop: '#3c5750', roofMid: '#2a403a', roofDark: '#1e2e2a',
    trimMain: '#2d4d3f', trimLight: '#3c6654', rivet: '#e0bf63',
    stripe: '#e6c35c', chassis: '#181a24', chassisHi: '#2a2f40',
    wallMain: '#63412b', wallAlt: '#573824', wallDark: '#362115',
    wainscot: '#472c1c', wainscotPanel: '#382114', wainscotHi: '#7a5236',
    railColor: '#c9a353', floorColor: '#362217', carpet: '#8c2832', carpetDot: '#e3bf62',
  })

  // 3 прозрачных окна коридора
  drawWindow(c, 10, 17, 22, 24, { frame: '#c9a353', curtain: '#9e3838', curtainDark: '#692121' })
  drawWindow(c, 60, 17, 22, 24, { frame: '#c9a353', curtain: '#9e3838', curtainDark: '#692121' })
  drawWindow(c, 106, 17, 26, 24, { frame: '#c9a353', curtain: '#9e3838', curtainDark: '#692121' })

  // Латунный поручень вдоль окон
  c.hline(8, 36, 126, '#d9b55b')
  c.hline(8, 37, 126, '#59421c')

  // Две закрытые двери купе (px=46 -> x=-42 и px=94 -> x=+6)
  for (const [dx, num] of [[37, '3'], [86, '4']]) {
    c.box(dx, 17, 18, 45, '#543522', '#171210')
    c.box(dx + 3, 21, 12, 16, '#402617', '#26160d')
    c.box(dx + 3, 41, 12, 17, '#402617', '#26160d')
    // Номерная табличка и латунная ручка
    c.rect(dx + 6, 19, 6, 3, '#d9b55b')
    c.px(dx + 8, 20, '#26180d')
    c.px(dx + 10, 20, num === '3' ? '#26180d' : '#593b1a')
    c.rect(dx + 14, 40, 2, 4, '#f0cc6e')
  }

  // Тёплый проём двери в вагон-ресторан справа (x=+64 -> px=152)
  c.box(144, 16, 22, 46, '#472a1a', '#171210')
  c.box(148, 21, 14, 22, '#e8a848', '#26160d')
  c.rect(150, 23, 10, 18, '#ffd98a', 0.65)
  c.rect(146, 40, 2, 4, '#f5d273')
  // Тёплый ореол от двери ресторана
  c.circle(155, 34, 16, '#ffb84d', 0.1)

  // Настенные бра
  drawWallLamp(c, 58, 19)
  drawWallLamp(c, 138, 19)

  c.save('corridor_car.png')
  return c
}

// =========================================================================
// 3. ПЛАЦКАРТ · ЮНОСТЬ (platzkart_car.png) — Сцена 3
// =========================================================================
function buildPlatzkartCar() {
  const c = new PixelCanvas(176, 83)
  drawCarShell(c, {
    roofTop: '#3e4a59', roofMid: '#2d3645', roofDark: '#1f2530',
    trimMain: '#38304d', trimLight: '#4e426b', rivet: '#e8b666',
    stripe: '#e8b35a', chassis: '#181724', chassisHi: '#2c2940',
    wallMain: '#593748', wallAlt: '#4d2e3e', wallDark: '#2e1a26',
    wainscot: '#422534', wainscotPanel: '#331c28', wainscotHi: '#784c62',
    railColor: '#c98e63', floorColor: '#2e1d29', carpet: '#87334f', carpetDot: '#f2b872',
  })

  // 3 больших прозрачных окна (по одному на отсек)
  drawWindow(c, 22, 16, 28, 25, { frame: '#d99e62', curtain: '#b85468', curtainDark: '#752e41' })
  drawWindow(c, 74, 16, 28, 25, { frame: '#d99e62', curtain: '#b85468', curtainDark: '#752e41' })
  drawWindow(c, 126, 16, 28, 25, { frame: '#d99e62', curtain: '#b85468', curtainDark: '#752e41' })

  // Инициалы на запотевшем левом окне (Первая любовь)
  c.rect(28, 22, 14, 12, '#e6d8f2', 0.18)
  c.px(31, 27, '#fff0f5', 0.65); c.px(32, 26, '#fff0f5', 0.65); c.px(33, 27, '#fff0f5', 0.65)
  c.px(36, 27, '#fff0f5', 0.65); c.px(38, 26, '#fff0f5', 0.65); c.px(39, 27, '#fff0f5', 0.65)

  // Перегородки 3 отсеков (px=63 и px=113)
  for (const divX of [62, 112]) {
    c.box(divX, 13, 4, 49, '#3d222e', '#171014')
    c.vline(divX + 1, 14, 47, '#593444')
  }

  // --- ОТСЕК 1 (левый, центр px=42 -> x=-46): Кассетный плеер и полка ---
  // Верхняя багажная полка
  c.box(8, 24, 14, 4, '#36202a', '#140e12')
  c.box(10, 19, 9, 5, '#6b4738', '#140e12') // рюкзак
  // Боковая сидушка + столик
  c.box(9, 49, 14, 13, '#6e3242', '#171014')
  c.box(26, 48, 28, 4, '#80523c', '#171014')
  c.rect(38, 52, 4, 10, '#2e1b18')
  // Кассетный плеер на столике (px=36..48, y=42..48)
  c.box(36, 43, 12, 6, '#232838', '#101218')
  c.rect(38, 45, 3, 2, '#d4dce8') // левая катушка
  c.rect(43, 45, 3, 2, '#d4dce8') // правая катушка
  c.px(46, 44, '#ff6ba6')         // розовый диод
  c.hline(32, 47, 4, '#141720')   // провод наушников
  c.circle(31, 46, 1.5, '#c7cedb')

  // --- ОТСЕК 2 (центр, px=88 -> x=0): Полки и Акустическая гитара ---
  // Верхняя полка
  c.box(68, 27, 40, 4, '#472834', '#171014')
  // Нижняя полка с пледом
  c.box(68, 50, 40, 12, '#6e3242', '#171014')
  c.rect(70, 50, 36, 4, '#9e4756')
  // Детальная акустическая гитара на полке (px=74..102, y=42..51)
  c.circle(80, 47, 4.2, '#171010')
  c.circle(80, 47, 3.2, '#d9883b')
  c.circle(85, 47, 3.3, '#171010')
  c.circle(85, 47, 2.3, '#d9883b')
  c.rect(81, 46, 3, 2, '#3d2211') // розетка
  c.rect(88, 46, 12, 2, '#59331a') // гриф
  c.hline(82, 47, 18, '#f0d8a8', 0.65) // струны
  c.box(99, 45, 4, 4, '#3d2211', '#140e0e') // голова грифа с колками
  c.px(100, 44, '#f2d079'); c.px(102, 44, '#f2d079')

  // --- ОТСЕК 3 (правый, центр px=132 -> x=+44): Столик с порванным фото ---
  c.box(120, 48, 28, 4, '#80523c', '#171014')
  c.rect(132, 52, 4, 10, '#2e1b18')
  c.box(150, 49, 16, 13, '#6e3242', '#171014')
  // 4 фрагмента порванного фото на столике
  c.box(123, 45, 5, 4, '#efe4d2', '#261e1a')
  c.box(129, 44, 6, 4, '#e3d5be', '#261e1a')
  c.box(136, 45, 5, 4, '#efe4d2', '#261e1a')
  c.box(142, 46, 4, 3, '#d9cbb4', '#261e1a')

  // Закатные тёплые лампы
  drawWallLamp(c, 55, 19, '#ffbe78', '#ff9955', 11)
  drawWallLamp(c, 106, 19, '#ffbe78', '#ff9955', 11)
  drawWallLamp(c, 159, 19, '#ffbe78', '#ff9955', 10)

  c.save('platzkart_car.png')
  return c
}

// =========================================================================
// 4. ТЕХНИЧЕСКИЙ ВАГОН · ЗАВОД (factory_car.png) — Сцена 4
// =========================================================================
function buildFactoryCar() {
  const c = new PixelCanvas(176, 83)
  drawCarShell(c, {
    roofTop: '#3a3e45', roofMid: '#292c32', roofDark: '#1c1e22',
    trimMain: '#30343b', trimLight: '#454a54', rivet: '#8c929e',
    stripe: '#b87635', chassis: '#14151a', chassisHi: '#262933',
    wallMain: '#2e3238', wallAlt: '#272b30', wallDark: '#1a1d21',
    wainscot: '#23262b', wainscotPanel: '#1c1f24', wainscotHi: '#3d424a',
    railColor: '#5c626e', floorColor: '#1a1c21', carpet: null, carpetDot: null,
  })

  // Решётчатый металлический пол
  for (let x = 6; x < 170; x += 4) c.px(x, 64, '#3c414d')

  // Два узких промышленных зарешёченных окна (прозрачные!)
  drawWindow(c, 24, 18, 22, 16, { frame: '#555b66', frameIn: '#1c1f24', curtain: null, sill: '#14161a', bars: true })
  drawWindow(c, 126, 18, 22, 16, { frame: '#555b66', frameIn: '#1c1f24', curtain: null, sill: '#14161a', bars: true })

  // Потолочная паровая магистраль с фланцами
  c.box(6, 12, 164, 5, '#545b66', '#14161a')
  c.hline(7, 13, 162, '#737c8a')
  for (let fx = 20; fx <= 156; fx += 26) {
    c.box(fx, 11, 4, 7, '#6b7380', '#14161a')
  }

  // Массивный клёпаный котёл слева (px=12..46)
  c.box(12, 34, 34, 28, '#383d47', '#121318')
  c.vline(15, 35, 26, '#4b525e')
  c.box(22, 47, 14, 11, '#261714', '#121318') // топка
  c.rect(24, 51, 10, 6, '#d9572b')
  c.rect(26, 53, 6, 4, '#ffae42')
  // Труба от котла вверх
  c.box(25, 16, 8, 19, '#4c525e', '#121318')

  // ГИГАНТСКАЯ ПАРОВАЯ ПАНЕЛЬ В ЦЕНТРЕ (px=60..116, y=28..62)
  c.box(60, 28, 56, 34, '#242830', '#101217')
  c.rect(62, 30, 52, 30, '#2e333d')
  // Манометры сверху панели
  for (const mx of [71, 88, 105]) {
    c.circle(mx, 35, 3.8, '#101217')
    c.circle(mx, 35, 2.8, '#e3dec8')
    c.px(mx, 35, '#121318')
    c.px(mx + 1, 34, '#d93636')
  }
  // Зона 1 (лево): Красный маховик-вентиль
  c.ring(72, 49, 6, '#121318')
  c.ring(72, 49, 5, '#c93838')
  c.hline(67, 49, 11, '#e64c4c')
  c.vline(72, 44, 11, '#e64c4c')
  c.circle(72, 49, 1.5, '#d9a441')

  // Зона 2 (центр): Рычаг сброса пара с жёлто-чёрной полосой
  c.box(84, 42, 8, 17, '#181a20', '#101217')
  for (let sy = 43; sy < 58; sy += 3) c.hline(85, sy, 6, '#dba43b')
  c.box(87, 39, 3, 14, '#c7cdd6', '#101217')
  c.box(85, 38, 7, 4, '#e6a832', '#101217')

  // Зона 3 (право): Кнопка пресса
  c.box(98, 43, 13, 15, '#3b2024', '#101217')
  c.box(100, 45, 9, 9, '#e03636', '#101217')
  c.rect(101, 46, 7, 2, '#ff8080')

  // Аварийные красные лампы в клетках сверху (px=54, px=122)
  for (const lx of [54, 122]) {
    c.circle(lx, 22, 11, '#ff2b2b', 0.14)
    c.box(lx - 3, 18, 7, 5, '#ff3d3d', '#121318')
    c.hline(lx - 2, 19, 5, '#ffaaaa')
  }

  // Дверь в светлый тамбур справа (px=152)
  c.box(150, 19, 18, 43, '#586978', '#121318')
  c.box(154, 24, 10, 18, '#c7ecff', '#2b3945')
  c.rect(152, 40, 2, 4, '#dce8f2')

  c.save('factory_car.png')
  return c
}

// =========================================================================
// 5. ТИХИЙ ТАМБУР · ОСОЗНАНИЕ (vestibule_car.png) — Сцена 5
// =========================================================================
function buildVestibuleCar() {
  const c = new PixelCanvas(176, 83)
  drawCarShell(c, {
    roofTop: '#95b2c7', roofMid: '#7695ab', roofDark: '#5b788c',
    trimMain: '#6d8ca1', trimLight: '#8eadc2', rivet: '#eef7fc',
    stripe: '#e8f4fc', chassis: '#4c6170', chassisHi: '#6b8496',
    wallMain: '#d2e6f2', wallAlt: '#c7dfed', wallDark: '#9bb8cc',
    wainscot: '#b5d2e3', wainscotPanel: '#a6c6d9', wainscotHi: '#eaf6fc',
    railColor: '#ffffff', floorColor: '#9eb8c9', carpet: '#bfd8e8', carpetDot: '#ffffff',
  })

  // Два широких панорамных прозрачных окна
  drawWindow(c, 16, 16, 30, 28, { frame: '#eef7fc', frameIn: '#8aa7ba', curtain: null, sill: '#7b99ad' })
  drawWindow(c, 86, 16, 32, 28, { frame: '#eef7fc', frameIn: '#8aa7ba', curtain: null, sill: '#7b99ad' })

  // Высокое ЧИСТОЕ ЗЕРКАЛО слева (px=64 -> x=-24)
  c.box(54, 16, 20, 44, '#7d9cb0', '#3d5463')
  c.box(56, 18, 16, 40, '#e6f5ff', '#5d7a8c')
  c.rect(57, 19, 14, 18, '#f5fbff')
  // Чистые диагональные блики на стекле зеркала
  for (let k = 0; k < 12; k++) {
    c.px(58 + k, 32 - k, '#ffffff', 0.9)
    c.px(59 + k, 33 - k, '#ffffff', 0.7)
    c.px(58 + k, 50 - k, '#ffffff', 0.65)
  }

  // Сияющая дверь в кабину паровоза справа (px=152)
  c.circle(154, 38, 18, '#ffffff', 0.25)
  c.box(144, 15, 22, 47, '#eef8ff', '#678599')
  c.rect(147, 19, 16, 39, '#ffffff')
  c.rect(146, 39, 2, 4, '#b8ccd9')

  // Белые мягкие светильники сверху
  drawWallLamp(c, 80, 14, '#ffffff', '#ffffff', 12)
  drawWallLamp(c, 132, 14, '#ffffff', '#ffffff', 12)

  c.save('vestibule_car.png')
  return c
}

// =========================================================================
// 6. ПИКСЕЛЬНАЯ «ТЫКАЛКА» ! (ui_excl_2frames.png, 24×16 = 2 кадра 12×16)
// =========================================================================
function buildExclIcon() {
  const c = new PixelCanvas(24, 16)
  const drawFrame = (ox, oy, bright) => {
    const fill = bright ? '#ffe680' : '#f2bd49'
    const hi = '#ffffff'
    const out = '#171110'
    // Верхняя палочка !
    c.box(ox + 4, oy + 1, 4, 9, fill, out)
    c.vline(ox + 5, oy + 2, 6, hi, bright ? 0.85 : 0.45)
    // Точка !
    c.box(ox + 4, oy + 11, 4, 4, fill, out)
    c.px(ox + 5, oy + 12, hi, bright ? 0.85 : 0.45)
  }
  drawFrame(0, 1, false)
  drawFrame(12, 0, true)
  c.save('ui_excl_2frames.png')
}

// --- Сборка и увеличенный лист-превью в /tmp/preview_wagons.png ---
const wagons = [
  ['tail_car', buildTailCar()],
  ['corridor_car', buildCorridorCar()],
  ['platzkart_car', buildPlatzkartCar()],
  ['factory_car', buildFactoryCar()],
  ['vestibule_car', buildVestibuleCar()],
]
buildExclIcon()

const scale = 4
const pw = 176 * scale
const ph = (83 * wagons.length + 12 * (wagons.length + 1)) * scale
const preview = new PixelCanvas(pw, ph)
preview.rect(0, 0, pw, ph, '#182230')
wagons.forEach(([, wCanv], idx) => {
  const baseY = (12 + idx * 95) * scale
  for (let y = 0; y < wCanv.h; y++) {
    for (let x = 0; x < wCanv.w; x++) {
      const si = (y * wCanv.w + x) * 4
      const a = wCanv.data[si + 3] / 255
      if (a <= 0) continue
      const hex =
        '#' +
        wCanv.data[si].toString(16).padStart(2, '0') +
        wCanv.data[si + 1].toString(16).padStart(2, '0') +
        wCanv.data[si + 2].toString(16).padStart(2, '0')
      preview.rect(x * scale, baseY + y * scale, scale, scale, hex, a)
    }
  }
})
fs.writeFileSync('/tmp/preview_wagons.png', encodePng(pw, ph, preview.data))
console.log('Generated 6 PNGs into assets/art/train_wide/layers/ and /tmp/preview_wagons.png')