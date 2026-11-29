export const CAMERA = {
    zoomThirdPerson: 2.55,  // Полный кадр train_wide 320×180: небо, поезд и арки виадука
    zoomFirstPerson: 4.1,   // Плавный наезд камеры при переходе в 1-е лицо
    zoomLerp: 6.5,          // Скорость плавного зума, 1/с
    followLerp: 7.0,        // Плавность следования камеры за героем, 1/с
    offsetY: 0,             // Вертикальный центр холста 320×180
} as const

export const PLAYER = {
    speed: 54,              // world units/s — шаг по вагону
    interactRadius: 22,     // world units — зона срабатывания точки интереса
    tapStopRadius: 3,       // world units — точность остановки при тапе по полу
    floorY: -20,            // Линия красного коврика внутри 176×83 вагона
} as const

export const TRAIN = {
    carWidth: 176,          // Точная ширина слоёв вагона
    carHeight: 83,          // Точная высота слоёв вагона
    carCenterY: 3.5,        // Вертикальный центр вагона на холсте 320×180
    couplerGap: 12,         // Ширина межвагонной сцепки-гармошки
    stepX: 188,             // Шаг между центрами соседних вагонов (176 + 12)
    clackPeriod: 1.15,      // с — ритм парного стука колёс «clack-clack»
    clackAmp: 0.45,         // world units — лёгкий толчок вагона на стыке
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
