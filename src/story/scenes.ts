export type CarId = 'coupe' | 'corridor' | 'dining' | 'platzkart' | 'factory' | 'vestibule' | 'cab'

export type PropDef = {
    id: string
    x: number
    y: number
    w: number
    h: number
    color: string
    z?: number
}

export type LampDef = {
    x: number
    y: number
    color: string
    glowColor: string
    glowSize: number
    blink?: boolean
}

export type HotspotDef = {
    id: string
    label: string
    x: number
    focusY?: number
    radius?: number
}

export type NpcDef = {
    id: string
    kind: 'conductor' | 'young_hero'
    x: number
    direction: 'W' | 'E' | 'S'
}

export type CarSceneDef = {
    id: CarId
    chapter: string
    title: string
    subtitle: string
    width: number
    walkMinX: number
    walkMaxX: number
    spawnX: number
    skyBands: [string, string, string, string]
    treeColor: string
    poleColor: string
    bridgeColor: string
    shellColor: string
    wallColor: string
    wallPanelColor: string
    floorColor: string
    carpetColor: string
    windows: Array<{ x: number; w: number; h: number }>
    lamps: LampDef[]
    props: PropDef[]
    silhouettesX?: number[]
    steamX?: number[]
    hotspots: HotspotDef[]
    npcs: NpcDef[]
    showAdjacentLeft?: boolean
    showAdjacentRight?: boolean
    isCab?: boolean
}

export const SCENES: Record<CarId, CarSceneDef> = {
    // СЦЕНА 1A: КУПЕ (холодный синий + тусклый жёлтый ночник)
    coupe: {
        id: 'coupe',
        chapter: 'СЦЕНА 1 · КУПЕ',
        title: 'Вагон № ? · Купе',
        subtitle: 'Холодный сумрак и тихий стук колёс',
        width: 132,
        walkMinX: -52,
        walkMaxX: 52,
        spawnX: -32,
        skyBands: ['#091224', '#132645', '#1d3b66', '#2c4f7c'],
        treeColor: '#070f1c',
        poleColor: '#0c182b',
        bridgeColor: '#0d1522',
        shellColor: '#0e1624',
        wallColor: '#1b273b',
        wallPanelColor: '#24344d',
        floorColor: '#161e2e',
        carpetColor: '#2e3e59',
        windows: [{ x: 0, w: 34, h: 18 }],
        lamps: [
            { x: -16, y: 20, color: '#f7d372', glowColor: '#f7c95c26', glowSize: 38 },
        ],
        props: [
            // Левая нижняя и верхняя полки
            { id: 'bunk_low', x: -42, y: -12, w: 30, h: 8, color: '#273a54', z: 1 },
            { id: 'pillow', x: -50, y: -4, w: 10, h: 5, color: '#c8d2e0', z: 2 },
            { id: 'blanket', x: -37, y: -4, w: 18, h: 4, color: '#39557a', z: 2 },
            { id: 'bunk_up', x: -42, y: 8, w: 28, h: 5, color: '#1f2f45', z: 1 },
            // Столик под окном + чай + мятый билет
            { id: 'table_leg', x: 0, y: -12, w: 4, h: 10, color: '#152030', z: 1 },
            { id: 'table_top', x: 0, y: -2, w: 24, h: 4, color: '#3e4e68', z: 2 },
            { id: 'tea_cup', x: -5, y: 2, w: 5, h: 6, color: '#d4b46c', z: 3 },
            { id: 'tea_glow', x: -5, y: 5, w: 8, h: 8, color: '#ffd27533', z: 2 },
            { id: 'ticket_item', x: 6, y: 2, w: 6, h: 3, color: '#ebe2cc', z: 3 },
            // Правая полка со старой газетой
            { id: 'bench_r', x: 28, y: -12, w: 22, h: 8, color: '#273a54', z: 1 },
            { id: 'newspaper_item', x: 26, y: -4, w: 10, h: 4, color: '#d2d7e0', z: 2 },
            // Дверь купе справа и запотевшее зеркало
            { id: 'door_box', x: 55, y: -12, w: 14, h: 32, color: '#172233', z: 1 },
            { id: 'mirror_glass', x: 55, y: -2, w: 8, h: 16, color: '#8baac4', z: 2 },
            { id: 'mirror_fog', x: 55, y: -2, w: 8, h: 16, color: '#dce8f277', z: 3 },
        ],
        hotspots: [
            { id: 'tea', label: 'Стакан чая', x: -7, focusY: 2 },
            { id: 'ticket', label: 'Мятый билет', x: 7, focusY: 2 },
            { id: 'newspaper', label: 'Газета', x: 26, focusY: -2 },
            { id: 'mirror', label: 'Зеркало на двери', x: 51, focusY: 4 },
        ],
        npcs: [],
        showAdjacentLeft: true,
        showAdjacentRight: true,
    },

    // СЦЕНА 1B: КОРИДОР (холодный синий + жёлтый ночник)
    corridor: {
        id: 'corridor',
        chapter: 'СЦЕНА 1 · КОРИДОР',
        title: 'Коридор вагона',
        subtitle: 'Все купе закрыты. Впереди стоит Проводница',
        width: 220,
        walkMinX: -94,
        walkMaxX: 94,
        spawnX: -82,
        skyBands: ['#091224', '#132645', '#1d3b66', '#2b4d78'],
        treeColor: '#070f1c',
        poleColor: '#0c182b',
        bridgeColor: '#0d1522',
        shellColor: '#0e1624',
        wallColor: '#192538',
        wallPanelColor: '#22314a',
        floorColor: '#141c2b',
        carpetColor: '#3a4966',
        windows: [
            { x: -66, w: 30, h: 18 },
            { x: -18, w: 30, h: 18 },
            { x: 30, w: 30, h: 18 },
            { x: 74, w: 22, h: 18 },
        ],
        lamps: [
            { x: -42, y: 21, color: '#f2cc6b', glowColor: '#f2c85b22', glowSize: 34 },
            { x: 6, y: 21, color: '#f2cc6b', glowColor: '#f2c85b22', glowSize: 34 },
            { x: 56, y: 21, color: '#f7d883', glowColor: '#f7d8832c', glowSize: 40 },
        ],
        props: [
            // Закрытые двери соседних купе
            { id: 'cdoor1', x: -42, y: -12, w: 14, h: 28, color: '#141e2e', z: 1 },
            { id: 'cdoor2', x: 6, y: -12, w: 14, h: 28, color: '#141e2e', z: 1 },
            // Дверь в тёплый вагон-ресторан справа
            { id: 'dining_door', x: 100, y: -12, w: 12, h: 32, color: '#5c4028', z: 1 },
            { id: 'dining_glow', x: 100, y: -4, w: 18, h: 26, color: '#f5b84b36', z: 2 },
        ],
        hotspots: [
            { id: 'closed_coupe', label: 'Закрытое купе', x: -42, focusY: 2 },
            { id: 'conductor_1', label: 'Проводница', x: 54, focusY: 2, radius: 26 },
            { id: 'to_dining', label: 'Вагон-ресторан', x: 92, focusY: 4 },
        ],
        npcs: [
            { id: 'conductor', kind: 'conductor', x: 62, direction: 'W' },
        ],
        showAdjacentLeft: true,
        showAdjacentRight: true,
    },

    // СЦЕНА 2: ВАГОН-РЕСТОРАН (тёплый медовый, золотистый, светло-зелёный за окном)
    dining: {
        id: 'dining',
        chapter: 'СЦЕНА 2 · ДЕТСТВО',
        title: 'Вагон-ресторан',
        subtitle: 'Медовый свет, звон ложечек и родной запах кухни',
        width: 220,
        walkMinX: -94,
        walkMaxX: 94,
        spawnX: -82,
        skyBands: ['#8ac97d', '#c5e384', '#f7df7c', '#ffd166'],
        treeColor: '#4c8047',
        poleColor: '#365c33',
        bridgeColor: '#3b2416',
        shellColor: '#29170f',
        wallColor: '#5c331e',
        wallPanelColor: '#734227',
        floorColor: '#3d2215',
        carpetColor: '#8f3924',
        windows: [
            { x: -64, w: 34, h: 18 },
            { x: -16, w: 34, h: 18 },
            { x: 32, w: 34, h: 18 },
            { x: 74, w: 24, h: 18 },
        ],
        lamps: [
            { x: -64, y: 21, color: '#ffe18c', glowColor: '#ffcb5230', glowSize: 44 },
            { x: -16, y: 21, color: '#ffe18c', glowColor: '#ffcb5230', glowSize: 44 },
            { x: 32, y: 21, color: '#ffe18c', glowColor: '#ffcb5235', glowSize: 48 },
        ],
        props: [
            // Тёплая печка слева (как на референсе)
            { id: 'stove', x: -86, y: -12, w: 12, h: 24, color: '#2b1b17', z: 1 },
            { id: 'stove_fire', x: -86, y: -8, w: 6, h: 7, color: '#ff8a2b', z: 2 },
            // Столики с силуэтами и тёплыми абажурами
            { id: 'dt1', x: -58, y: -12, w: 22, h: 10, color: '#7a4526', z: 1 },
            { id: 'dt1_cloth', x: -58, y: -2, w: 24, h: 3, color: '#f7ebd2', z: 2 },
            { id: 'dt2', x: -16, y: -12, w: 22, h: 10, color: '#7a4526', z: 1 },
            { id: 'dt2_cloth', x: -16, y: -2, w: 24, h: 3, color: '#f7ebd2', z: 2 },
            // Столик ГГ с меню и стаканом
            { id: 'dt3', x: 34, y: -12, w: 26, h: 10, color: '#8a502c', z: 1 },
            { id: 'dt3_cloth', x: 34, y: -2, w: 28, h: 3, color: '#fff5de', z: 2 },
            { id: 'menu_card', x: 29, y: 1, w: 7, h: 5, color: '#f2d388', z: 3 },
            { id: 'tea_cup_2', x: 40, y: 1, w: 5, h: 6, color: '#d4b46c', z: 3 },
            // Дверь в Плацкарт справа
            { id: 'door_platz', x: 100, y: -12, w: 12, h: 32, color: '#4d2a1b', z: 1 },
        ],
        silhouettesX: [-68, -48, -26, -6],
        hotspots: [
            { id: 'dining_table', label: 'Накрытый столик', x: 34, focusY: 2, radius: 26 },
            { id: 'to_platzkart', label: 'В плацкарт', x: 92, focusY: 4 },
        ],
        npcs: [],
        showAdjacentLeft: true,
        showAdjacentRight: true,
    },

    // СЦЕНА 3: ПЛАЦКАРТ (закатный оранжевый и фиолетовый — романтика и уходящая юность)
    platzkart: {
        id: 'platzkart',
        chapter: 'СЦЕНА 3 · ЮНОСТЬ',
        title: 'Вагон-плацкарт',
        subtitle: 'Три отсека памяти в фиолетовом закате',
        width: 240,
        walkMinX: -104,
        walkMaxX: 104,
        spawnX: -94,
        skyBands: ['#3c1c57', '#7b2c6b', '#d95b43', '#f79d42'],
        treeColor: '#221033',
        poleColor: '#190b26',
        bridgeColor: '#1e1029',
        shellColor: '#1d1326',
        wallColor: '#3a2245',
        wallPanelColor: '#4c2d59',
        floorColor: '#291833',
        carpetColor: '#75334e',
        windows: [
            { x: -64, w: 34, h: 18 },
            { x: -2, w: 34, h: 18 },
            { x: 60, w: 34, h: 18 },
        ],
        lamps: [
            { x: -64, y: 21, color: '#ffae70', glowColor: '#ff90522c', glowSize: 42 },
            { x: -2, y: 21, color: '#ffae70', glowColor: '#ff90522c', glowSize: 42 },
            { x: 60, y: 21, color: '#ffae70', glowColor: '#ff90522c', glowSize: 42 },
        ],
        props: [
            // Перегородки 3 отсеков
            { id: 'div1', x: -33, y: -12, w: 4, h: 32, color: '#261430', z: 2 },
            { id: 'div2', x: 29, y: -12, w: 4, h: 32, color: '#261430', z: 2 },
            // Отсек 1: Кассетный плеер и запотевшее окно (Первая любовь)
            { id: 'p_table1', x: -64, y: -12, w: 20, h: 10, color: '#5c334a', z: 1 },
            { id: 'cassette', x: -64, y: -2, w: 9, h: 5, color: '#262b38', z: 3 },
            { id: 'cassette_led', x: -62, y: 0, w: 2, h: 2, color: '#ff70a6', z: 4 },
            // Отсек 2: Гитара на полке (Хобби)
            { id: 'p_bunk2', x: -2, y: -12, w: 28, h: 9, color: '#5c334a', z: 1 },
            { id: 'guitar_body', x: -6, y: -3, w: 10, h: 8, color: '#d4823b', z: 3 },
            { id: 'guitar_neck', x: 4, y: 0, w: 12, h: 3, color: '#5e3418', z: 3 },
            // Отсек 3: Порванное фото на столике (Друзья)
            { id: 'p_table3', x: 60, y: -12, w: 22, h: 10, color: '#5c334a', z: 1 },
            { id: 'photo_bits', x: 60, y: -2, w: 11, h: 4, color: '#f2e8dc', z: 3 },
            // Дверь в Технический вагон
            { id: 'door_factory', x: 110, y: -12, w: 12, h: 32, color: '#3b3d42', z: 1 },
        ],
        hotspots: [
            { id: 'cassette', label: 'Кассетный плеер', x: -64, focusY: 2 },
            { id: 'guitar', label: 'Старая гитара', x: -2, focusY: 2 },
            { id: 'photo', label: 'Порванное фото', x: 60, focusY: 2 },
            { id: 'to_factory', label: 'Технический вагон', x: 100, focusY: 4 },
        ],
        npcs: [],
        showAdjacentLeft: true,
        showAdjacentRight: true,
    },

    // СЦЕНА 4: ТЕХНИЧЕСКИЙ ВАГОН (грязно-серый, чёрный и мигающий красный)
    factory: {
        id: 'factory',
        chapter: 'СЦЕНА 4 · ЗАВОД',
        title: 'Технический вагон',
        subtitle: 'Ты можешь забыть завод, а он тебя — нет',
        width: 200,
        walkMinX: -84,
        walkMaxX: 84,
        spawnX: -74,
        skyBands: ['#111214', '#1d1f24', '#2c2f36', '#3d414a'],
        treeColor: '#0a0b0d',
        poleColor: '#16181c',
        bridgeColor: '#111214',
        shellColor: '#141518',
        wallColor: '#292c32',
        wallPanelColor: '#363a42',
        floorColor: '#1c1e22',
        carpetColor: '#25282e',
        windows: [
            { x: -54, w: 22, h: 12 },
            { x: 54, w: 22, h: 12 },
        ],
        lamps: [
            { x: -34, y: 21, color: '#ff3b3b', glowColor: '#ff2b2b30', glowSize: 44, blink: true },
            { x: 34, y: 21, color: '#ff3b3b', glowColor: '#ff2b2b30', glowSize: 44, blink: true },
        ],
        props: [
            // Трубы и котёл
            { id: 'pipe_h', x: 0, y: 14, w: 184, h: 4, color: '#4c515c', z: 1 },
            { id: 'boiler', x: -44, y: -12, w: 24, h: 28, color: '#393e47', z: 1 },
            // Гигантская паровая панель в центре
            { id: 'panel_base', x: 0, y: -12, w: 46, h: 26, color: '#21242b', z: 1 },
            { id: 'valve_l', x: -14, y: -2, w: 9, h: 9, color: '#c44536', z: 2 },
            { id: 'lever_c', x: 0, y: -4, w: 4, h: 13, color: '#d9a441', z: 2 },
            { id: 'press_r', x: 14, y: -2, w: 9, h: 7, color: '#d93838', z: 2 },
            // Дверь в Тамбур
            { id: 'door_vestibule', x: 90, y: -12, w: 12, h: 32, color: '#6b7d8f', z: 1 },
            { id: 'vestibule_light', x: 90, y: -4, w: 14, h: 24, color: '#c7ecff33', z: 2 },
        ],
        steamX: [-42, -10, 14, 48],
        hotspots: [
            { id: 'steam_panel', label: 'Паровая панель', x: 0, focusY: 2, radius: 28 },
            { id: 'to_vestibule', label: 'В тихий тамбур', x: 82, focusY: 4 },
        ],
        npcs: [],
        showAdjacentLeft: true,
        showAdjacentRight: true,
    },

    // СЦЕНА 5: ТАМБУР (стерильный светло-голубой, плавно переходящий в белый)
    vestibule: {
        id: 'vestibule',
        chapter: 'СЦЕНА 5 · ОСОЗНАНИЕ',
        title: 'Тихий тамбур',
        subtitle: 'Чистый свет. Больше некуда спешить',
        width: 170,
        walkMinX: -70,
        walkMaxX: 70,
        spawnX: -58,
        skyBands: ['#b8dcf2', '#d2ebfa', '#e8f5fd', '#ffffff'],
        treeColor: '#9bc4de',
        poleColor: '#a6cde6',
        bridgeColor: '#6f8ea3',
        shellColor: '#4c6578',
        wallColor: '#c5dfee',
        wallPanelColor: '#d9edf8',
        floorColor: '#8aa7ba',
        carpetColor: '#a8c6d9',
        windows: [
            { x: -34, w: 28, h: 20 },
            { x: 26, w: 28, h: 20 },
        ],
        lamps: [
            { x: 0, y: 21, color: '#ffffff', glowColor: '#ffffff44', glowSize: 56 },
        ],
        props: [
            // Чистое зеркало слева
            { id: 'clean_mirror_frame', x: -24, y: -12, w: 14, h: 28, color: '#5c788c', z: 1 },
            { id: 'clean_mirror', x: -24, y: -10, w: 10, h: 24, color: '#eef8ff', z: 2 },
            // Сияющая дверь в кабину машиниста справа
            { id: 'cab_door', x: 76, y: -12, w: 12, h: 34, color: '#ffffff', z: 1 },
            { id: 'cab_glow', x: 74, y: -4, w: 24, h: 34, color: '#ffffff55', z: 2 },
        ],
        hotspots: [
            { id: 'clean_mirror', label: 'Чистое зеркало', x: -24, focusY: 4 },
            { id: 'conductor_5', label: 'Проводница', x: 38, focusY: 2, radius: 26 },
            { id: 'to_cab', label: 'Кабина машиниста', x: 68, focusY: 4 },
        ],
        npcs: [
            { id: 'conductor', kind: 'conductor', x: 46, direction: 'W' },
        ],
        showAdjacentLeft: true,
        showAdjacentRight: true,
    },

    // СЦЕНА 6: КАБИНА МАШИНИСТА (чистый белый свет и покой)
    cab: {
        id: 'cab',
        chapter: 'СЦЕНА 6 · ФИНАЛ',
        title: 'Кабина машиниста',
        subtitle: 'За лобовым стеклом — сплошное мягкое сияние',
        width: 150,
        walkMinX: -58,
        walkMaxX: 44,
        spawnX: -48,
        skyBands: ['#e6f4fc', '#f2f9fd', '#fafdff', '#ffffff'],
        treeColor: '#e2f1fa',
        poleColor: '#d9ecf7',
        bridgeColor: '#b3cad9',
        shellColor: '#7a95a8',
        wallColor: '#dcebf5',
        wallPanelColor: '#ebf4fa',
        floorColor: '#9eb6c7',
        carpetColor: '#bfd4e3',
        windows: [
            { x: -16, w: 46, h: 22 },
            { x: 42, w: 42, h: 28 },
        ],
        lamps: [
            { x: 38, y: 16, color: '#ffffff', glowColor: '#ffffff66', glowSize: 78 },
        ],
        props: [
            // Пульт управления и главный рычаг тормоза
            { id: 'console', x: 52, y: -12, w: 26, h: 16, color: '#465866', z: 1 },
            { id: 'brake_lever', x: 46, y: 4, w: 4, h: 12, color: '#d9534f', z: 2 },
            { id: 'windshield_glow', x: 64, y: -6, w: 18, h: 36, color: '#ffffffaa', z: 3 },
        ],
        hotspots: [
            { id: 'young_self', label: 'Машинист у пульта', x: 24, focusY: 2, radius: 28 },
            { id: 'brake_lever', label: 'Главный рычаг тормоза', x: 42, focusY: 4, radius: 24 },
        ],
        npcs: [
            { id: 'young_hero', kind: 'young_hero', x: 30, direction: 'W' },
        ],
        showAdjacentLeft: true,
        showAdjacentRight: false,
        isCab: true,
    },
}
