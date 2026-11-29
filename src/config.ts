export const CAMERA = {
  zoomThirdPerson: 2.55,
  zoomFirstPerson: 4.1,
  zoomLerp: 6.5,
  followLerp: 7.0,
  offsetY: 0,
} as const

export const PLAYER = {
  speed: 54,
  interactRadius: 22,
  tapStopRadius: 3,
  floorY: -20,
} as const

export const TRAIN = {
  carWidth: 176,
  carHeight: 83,
  carCenterY: 3.5,
  couplerGap: 12,
  stepX: 188,
  clackPeriod: 1.15,
  clackAmp: 0.45,
} as const

export const UI = {
  font: 'PixelUI',

  // Тёплая палитра вагона (дерево, уголь, латунь)
  bgDark: '#171214eb',
  card: '#1a1417f5',
  cardLight: '#2c2123',
  cardPressed: '#1f1719',

  borderLight: '#7a5c49',
  borderDark: '#0b0809',
  brassLight: '#ffe79e',
  brass: '#e3b34c',
  brassPressed: '#c29032',
  brassDark: '#734d14',

  danger: '#bd3333',
  dangerLight: '#ff7d7d',
  dangerDark: '#571212',
  dangerPressed: '#942424',

  ok: '#3c8f59',
  okLight: '#87e3a6',
  okDark: '#1b472b',

  paper: '#efe1c2',
  paperLight: '#fff7e6',
  paperDark: '#876d49',
  paperInk: '#261b10',
  paperMuted: '#634d34',

  text: '#f5ecd9',
  muted: '#b8a894',
  pad: '#241b1ee0',
  padPressed: '#3d2e33f2',
} as const