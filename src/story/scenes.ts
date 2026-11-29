import type { MoodId } from '../art'
import { TRAIN } from '../config'

export type CarId = 'coupe' | 'corridor' | 'dining' | 'platzkart' | 'factory' | 'vestibule' | 'cab'

export const CAR_ORDER: CarId[] = [
    'coupe',
    'corridor',
    'dining',
    'platzkart',
    'factory',
    'vestibule',
    'cab',
]

export type PropDef = {
    id: string
    x: number
    y: number
    w: number
    h: number
    color: string
    z?: number
}

export type HotspotDef = {
    id: string
    label: string
    x: number       // локальный X относительно центра вагона
    focusY?: number
    radius?: number
}

export type NpcDef = {
    id: string
    kind: 'conductor' | 'young_hero'
    x: number       // локальный X относительно центра вагона
    direction: 'W' | 'E' | 'S'
}

export type CarSceneDef = {
    id: CarId
    centerX: number
    mood: MoodId
    bgTopColor: string
    bgBottomColor: string
    chapter: string
    title: string
    subtitle: string
    walkMinX: number
    walkMaxX: number
    spawnX: number
    tintColor?: string
    tintOpacity?: number
    extraProps: PropDef[]
    redBlinkLampsX?: number[]
    steamX?: number[]
    hotspots: HotspotDef[]
    npcs: NpcDef[]
    isCab?: boolean
}

export const SCENES: Record<CarId, CarSceneDef> = {
    // 0. СЦЕНА 1A: КУПЕ (ночь с луной + все послойные ассеты дизайнера)
    coupe: {
        id: 'coupe',
        centerX: 0 * TRAIN.stepX,
        mood: 'night',
        bgTopColor: '#09111f',
        bgBottomColor: '#0a111a',
        chapter: 'СЦЕНА 1 · КУПЕ',
        title: 'Тёмное купе',
        subtitle: 'Ночь за окном и мерный стук колёс',
        walkMinX: -64,
        walkMaxX: 60,
        spawnX: -22,
        extraProps: [],
        hotspots: [
            { id: 'ticket', label: 'Мятый билет', x: -46, focusY: -6 },
            { id: 'tea', label: 'Стакан чая', x: -8, focusY: -4 },
            { id: 'newspaper', label: 'Газета', x: 12, focusY: -4 },
            { id: 'mirror', label: 'Зеркало на двери', x: 60, focusY: 2 },
        ],
        npcs: [],
    },

    // 1. СЦЕНА 1B: КОРИДОР (ночь + Проводница преграждает проход к ресторану)
    corridor: {
        id: 'corridor',
        centerX: 1 * TRAIN.stepX,
        mood: 'night',
        bgTopColor: '#09111f',
        bgBottomColor: '#0a111a',
        chapter: 'СЦЕНА 1 · КОРИДОР',
        title: 'Коридор вагона',
        subtitle: 'Все купе закрыты. Впереди стоит Проводница',
        walkMinX: -66,
        walkMaxX: 64,
        spawnX: -56,
        extraProps: [
            { id: 'c_door_1', x: -42, y: -20, w: 18, h: 36, color: '#2b1b12', z: 1 },
            { id: 'c_door_1_in', x: -42, y: -17, w: 14, h: 30, color: '#3b2618', z: 1.5 },
            { id: 'c_door_2', x: -8, y: -20, w: 18, h: 36, color: '#2b1b12', z: 1 },
            { id: 'c_door_2_in', x: -8, y: -17, w: 14, h: 30, color: '#3b2618', z: 1.5 },
        ],
        hotspots: [
            { id: 'closed_coupe', label: 'Закрытое купе', x: -42, focusY: -2 },
            { id: 'conductor_1', label: 'Проводница', x: 30, focusY: -2, radius: 24 },
            { id: 'to_dining', label: 'Вагон-ресторан', x: 64, focusY: 0 },
        ],
        npcs: [
            { id: 'conductor_corridor', kind: 'conductor', x: 40, direction: 'W' },
        ],
    },

    // 2. СЦЕНА 2: ВАГОН-РЕСТОРАН (золотой закат + dining_car.png)
    dining: {
        id: 'dining',
        centerX: 2 * TRAIN.stepX,
        mood: 'sunset',
        bgTopColor: '#a8442a',
        bgBottomColor: '#291512',
        chapter: 'СЦЕНА 2 · ДЕТСТВО',
        title: 'Вагон-ресторан',
        subtitle: 'Тёплый закат, звон ложечек и родной запах кухни',
        walkMinX: -66,
        walkMaxX: 68,
        spawnX: -56,
        extraProps: [],
        hotspots: [
            { id: 'dining_table', label: 'Накрытый столик', x: 19, focusY: -4, radius: 24 },
            { id: 'to_platzkart', label: 'В плацкарт', x: 66, focusY: 0 },
        ],
        npcs: [],
    },

    // 3. СЦЕНА 3: ПЛАЦКАРТ (фиолетово-оранжевые сумерки)
    platzkart: {
        id: 'platzkart',
        centerX: 3 * TRAIN.stepX,
        mood: 'dusk',
        bgTopColor: '#1b1636',
        bgBottomColor: '#121024',
        chapter: 'СЦЕНА 3 · ЮНОСТЬ',
        title: 'Вагон-плацкарт',
        subtitle: 'Три отсека памяти в сумерках юности',
        walkMinX: -68,
        walkMaxX: 68,
        spawnX: -58,
        tintColor: '#6d3c85',
        tintOpacity: 0.14,
        extraProps: [
            { id: 'p_div1', x: -24, y: -20, w: 3, h: 38, color: '#2b1d2e', z: 1.5 },
            { id: 'p_div2', x: 24, y: -20, w: 3, h: 38, color: '#2b1d2e', z: 1.5 },
            { id: 'p_tab1', x: -46, y: -20, w: 18, h: 9, color: '#4d2e28', z: 1 },
            { id: 'p_cass', x: -46, y: -11, w: 8, h: 4, color: '#1e2433', z: 2 },
            { id: 'p_cass_led', x: -44, y: -9, w: 2, h: 2, color: '#ff78b0', z: 2.5 },
            { id: 'p_bunk2', x: 0, y: -20, w: 24, h: 8, color: '#4d2e28', z: 1 },
            { id: 'p_gtr_b', x: -4, y: -12, w: 9, h: 7, color: '#cf7d36', z: 2 },
            { id: 'p_gtr_n', x: 5, y: -10, w: 11, h: 3, color: '#5c3318', z: 2 },
            { id: 'p_tab3', x: 44, y: -20, w: 18, h: 9, color: '#4d2e28', z: 1 },
            { id: 'p_photo', x: 44, y: -11, w: 10, h: 3, color: '#f2e8dc', z: 2 },
        ],
        hotspots: [
            { id: 'cassette', label: 'Кассетный плеер', x: -46, focusY: -4 },
            { id: 'guitar', label: 'Старая гитара', x: 0, focusY: -4 },
            { id: 'photo', label: 'Порванное фото', x: 44, focusY: -4 },
            { id: 'to_factory', label: 'Технический вагон', x: 66, focusY: 0 },
        ],
        npcs: [],
    },

    // 4. СЦЕНА 4: ТЕХНИЧЕСКИЙ ВАГОН (глубокая ночь + заводская панель, пар и красный свет)
    factory: {
        id: 'factory',
        centerX: 4 * TRAIN.stepX,
        mood: 'night',
        bgTopColor: '#09111f',
        bgBottomColor: '#0a111a',
        chapter: 'СЦЕНА 4 · ЗАВОД',
        title: 'Технический вагон',
        subtitle: 'Ты можешь забыть завод, а он тебя — нет',
        walkMinX: -66,
        walkMaxX: 66,
        spawnX: -56,
        tintColor: '#1a1d24',
        tintOpacity: 0.42,
        extraProps: [
            { id: 'f_pipe', x: 0, y: 14, w: 158, h: 4, color: '#454b57', z: 1.5 },
            { id: 'f_boiler', x: -44, y: -20, w: 22, h: 30, color: '#2b303a', z: 1.5 },
            { id: 'f_panel', x: 0, y: -20, w: 42, h: 26, color: '#1c2029', z: 1.5 },
            { id: 'f_valve', x: -13, y: -9, w: 8, h: 8, color: '#bf3f36', z: 2 },
            { id: 'f_lever', x: 0, y: -11, w: 4, h: 13, color: '#dba43b', z: 2 },
            { id: 'f_press', x: 13, y: -9, w: 8, h: 6, color: '#d93636', z: 2 },
        ],
        redBlinkLampsX: [-34, 34],
        steamX: [-40, -10, 14, 44],
        hotspots: [
            { id: 'steam_panel', label: 'Паровая панель', x: 0, focusY: -4, radius: 26 },
            { id: 'to_vestibule', label: 'В тихий тамбур', x: 64, focusY: 0 },
        ],
        npcs: [],
    },

    // 5. СЦЕНА 5: ТАМБУР (бело-голубое небо осознания)
    vestibule: {
        id: 'vestibule',
        centerX: 5 * TRAIN.stepX,
        mood: 'white',
        bgTopColor: '#c3d7e8',
        bgBottomColor: '#b4c9db',
        chapter: 'СЦЕНА 5 · ОСОЗНАНИЕ',
        title: 'Тихий тамбур',
        subtitle: 'Чистый свет. Больше некуда спешить',
        walkMinX: -64,
        walkMaxX: 64,
        spawnX: -52,
        tintColor: '#d9f0ff',
        tintOpacity: 0.25,
        extraProps: [
            { id: 'v_mirror_f', x: -24, y: -20, w: 14, h: 30, color: '#5c788c', z: 1.5 },
            { id: 'v_mirror_g', x: -24, y: -18, w: 10, h: 26, color: '#eef8ff', z: 2 },
        ],
        hotspots: [
            { id: 'clean_mirror', label: 'Чистое зеркало', x: -24, focusY: -2 },
            { id: 'conductor_5', label: 'Проводница', x: 28, focusY: -2, radius: 24 },
            { id: 'to_cab', label: 'Кабина машиниста', x: 62, focusY: 0 },
        ],
        npcs: [
            { id: 'conductor_vestibule', kind: 'conductor', x: 38, direction: 'W' },
        ],
    },

    // 6. СЦЕНА 6: КАБИНА МАШИНИСТА (чистое белое сияние)
    cab: {
        id: 'cab',
        centerX: 6 * TRAIN.stepX,
        mood: 'white',
        bgTopColor: '#c3d7e8',
        bgBottomColor: '#b4c9db',
        chapter: 'СЦЕНА 6 · ФИНАЛ',
        title: 'Кабина машиниста',
        subtitle: 'За лобовым стеклом — сплошное мягкое сияние',
        walkMinX: -60,
        walkMaxX: 46,
        spawnX: -48,
        tintColor: '#ffffff',
        tintOpacity: 0.3,
        extraProps: [
            { id: 'cab_console', x: 52, y: -20, w: 26, h: 16, color: '#3b4c59', z: 1.5 },
            { id: 'cab_brake', x: 46, y: -4, w: 4, h: 12, color: '#d94848', z: 2 },
        ],
        hotspots: [
            { id: 'young_self', label: 'Машинист у пульта', x: 24, focusY: -2, radius: 26 },
            { id: 'brake_lever', label: 'Главный рычаг тормоза', x: 44, focusY: -2, radius: 22 },
        ],
        npcs: [
            { id: 'young_hero', kind: 'young_hero', x: 32, direction: 'W' },
        ],
        isCab: true,
    },
}
