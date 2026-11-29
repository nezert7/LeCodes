export const CAMERA = {
    zoomThirdPerson: 3.6,   // Вид сбоку в разрезе: виден интерьер, окна и мост
    zoomFirstPerson: 6.2,   // Плавный наезд при переходе в 1-е лицо
    zoomLerp: 6.5,          // Скорость плавного зума, 1/с
    followLerp: 7.5,        // Плавность следования камеры по X/Y, 1/с
    offsetY: 8,             // Смещение камеры чуть выше пола вагона
} as const

export const PLAYER = {
    speed: 58,              // world units/s — бодрый шаг вдоль вагона
    interactRadius: 24,     // world units — зона срабатывания точки интереса
    tapStopRadius: 3,       // world units — точность остановки при тапе по полу
    floorY: -12,            // Y пола внутри вагона (ноги персонажа)
} as const

export const TRAIN = {
    clackPeriod: 1.15,      // с — ритм парного стука колёс «тук-тук»
    clackAmp: 0.45,         // world units — лёгкий толчок вагона на стыке
    treeSpeed: 78,          // world units/s — скорость пролёта деревьев за окнами
    railSpeed: 170,         // world units/s — скорость шпал под мостом
} as const

export const UI = {
    bgDark: '#0b0c12ee',
    card: '#151822f4',
    cardLight: '#212636',
    border: '#3a4158',
    accent: '#e8b35a',
    accentPressed: '#c9933c',
    danger: '#d94c4c',
    ok: '#59b879',
    text: '#f4efe6',
    muted: '#a9b0c2',
    pad: '#181c28cc',
    padPressed: '#343c54ee',
} as const
