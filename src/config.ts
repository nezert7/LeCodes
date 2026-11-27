export const CAMERA = {
    zoom: 3.6,              // 16px персонаж ≈ 58 логических px на экране телефона
    followLerp: 8,          // скорость плавного слежения камеры, 1/с
    swayAmp: 0.35,          // легкое покачивание вагона, world units
    swayFreq: 3.2,          // ритм стука колес, рад/с
} as const

export const PLAYER = {
    speed: 52,              // world units/s (~3.25 тайла в секунду)
    interactRadius: 24,     // world units — дистанция появления кнопки «Исследовать»
    tapStopRadius: 3,       // world units — дистанция остановки при тапе по полу
} as const

export const COLORS = {
    bg: '#100d14',
    panel: '#18141eee',
    panelBorder: '#3c3249',
    accent: '#e2a754',
    accentPressed: '#c2883a',
    text: '#f5efe6',
    textMuted: '#b8a99a',
    pad: '#251f2ecc',
    padPressed: '#453957ee',
} as const
