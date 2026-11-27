export type CarId = 'coupe' | 'corridor' | 'dining'

export type RectBounds = {
    minX: number
    maxX: number
    minY: number
    maxY: number
}

export type PropDef = {
    id: string
    x: number
    y: number
    w: number
    h: number
    color: string
    z?: number
    anchor?: [number, number]
}

export type HotspotDef = {
    id: string
    label: string
    x: number
    y: number
    radius?: number
}

export type NpcDef = {
    id: string
    kind: 'conductor'
    x: number
    y: number
    direction: 'S' | 'W' | 'E' | 'N'
}

export type CarDef = {
    id: CarId
    title: string
    subtitle: string
    bg: string
    width: number
    height: number
    walkBounds: RectBounds
    spawn: [number, number]
    props: PropDef[]
    hotspots: HotspotDef[]
    npcs: NpcDef[]
}

export const CARS: Record<CarId, CarDef> = {
    coupe: {
        id: 'coupe',
        title: 'Вагон № ? · Купе',
        subtitle: 'Тусклый свет и стук колес',
        bg: '#110d15',
        width: 112,
        height: 76,
        walkBounds: { minX: -40, maxX: 40, minY: -26, maxY: 10 },
        spawn: [-24, -6],
        props: [
            // Закат за окном
            { id: 'sky', x: 0, y: 27, w: 46, h: 16, color: '#f3a14b', z: -2, anchor: [0.5, 0.5] },
            { id: 'window_frame', x: 0, y: 27, w: 50, h: 2, color: '#3b241c', z: -1, anchor: [0.5, 0.5] },
            // Кровать (левая полка)
            { id: 'bed', x: -34, y: 4, w: 28, h: 14, color: '#6b2f35', z: 0 },
            { id: 'pillow', x: -42, y: 8, w: 9, h: 6, color: '#e6dccf', z: 1 },
            // Столик у окна
            { id: 'table', x: 0, y: 12, w: 24, h: 12, color: '#8a5837', z: 0 },
            { id: 'tea', x: -5, y: 15, w: 4, h: 5, color: '#d8b46c', z: 1 },
            { id: 'ticket_prop', x: 5, y: 14, w: 5, h: 3, color: '#f2e8cf', z: 1 },
            // Правая полка с газетой
            { id: 'bench', x: 34, y: 4, w: 28, h: 14, color: '#6b2f35', z: 0 },
            { id: 'paper', x: 34, y: 9, w: 9, h: 6, color: '#d6cfc2', z: 1 },
            // Дверь в коридор и зеркало на ней (нижняя стенка)
            { id: 'door', x: 0, y: -34, w: 22, h: 8, color: '#4d3024', z: -1 },
            { id: 'mirror', x: 0, y: -33, w: 12, h: 5, color: '#8da4b8', z: 0 },
        ],
        hotspots: [
            { id: 'ticket', label: 'Затертый билет', x: 5, y: 8 },
            { id: 'tea', label: 'Стакан чая', x: -6, y: 8 },
            { id: 'newspaper', label: 'Старая газета', x: 32, y: 0 },
            { id: 'mirror', label: 'Зеркало на двери', x: 0, y: -24 },
            { id: 'door_corridor', label: 'Выйти в коридор', x: 18, y: -24 },
        ],
        npcs: [],
    },

    corridor: {
        id: 'corridor',
        title: 'Коридор вагона',
        subtitle: 'Все купе заперты',
        bg: '#120e17',
        width: 220,
        height: 60,
        walkBounds: { minX: -96, maxX: 96, minY: -18, maxY: 6 },
        spawn: [-76, -6],
        props: [
            // Окна с теплым закатом
            { id: 'win1', x: -55, y: 20, w: 32, h: 12, color: '#e89342', z: -2, anchor: [0.5, 0.5] },
            { id: 'win2', x: 0, y: 20, w: 32, h: 12, color: '#e89342', z: -2, anchor: [0.5, 0.5] },
            { id: 'win3', x: 55, y: 20, w: 32, h: 12, color: '#e89342', z: -2, anchor: [0.5, 0.5] },
            // Ковровая дорожка
            { id: 'carpet', x: 0, y: -6, w: 204, h: 14, color: '#6b232a', z: -3, anchor: [0.5, 0.5] },
            // Закрытые двери купе
            { id: 'closed1', x: -30, y: -26, w: 18, h: 6, color: '#452b21', z: -1 },
            { id: 'closed2', x: 25, y: -26, w: 18, h: 6, color: '#452b21', z: -1 },
            // Проход в вагон-ресторан (справа)
            { id: 'dining_door', x: 104, y: -6, w: 8, h: 24, color: '#c48f45', z: -1, anchor: [0.5, 0.5] },
        ],
        hotspots: [
            { id: 'closed_coupe', label: 'Закрытое купе', x: -30, y: -16 },
            { id: 'conductor', label: 'Проводница', x: 42, y: -4, radius: 28 },
            { id: 'to_dining', label: 'Вагон-ресторан', x: 92, y: -6 },
        ],
        npcs: [
            { id: 'conductor_npc', kind: 'conductor', x: 48, y: -4, direction: 'W' },
        ],
    },

    dining: {
        id: 'dining',
        title: 'Вагон-ресторан · Детство',
        subtitle: 'Пахнет чем-то родным',
        bg: '#1a1110',
        width: 196,
        height: 76,
        walkBounds: { minX: -84, maxX: 84, minY: -26, maxY: 12 },
        spawn: [-72, -6],
        props: [
            // Закат в окнах ресторана
            { id: 'dwin1', x: -45, y: 28, w: 36, h: 14, color: '#f5b156', z: -2, anchor: [0.5, 0.5] },
            { id: 'dwin2', x: 10, y: 28, w: 36, h: 14, color: '#f5b156', z: -2, anchor: [0.5, 0.5] },
            { id: 'dwin3', x: 60, y: 28, w: 30, h: 14, color: '#f5b156', z: -2, anchor: [0.5, 0.5] },
            // Столики с белыми скатертями
            { id: 't1', x: -36, y: 8, w: 22, h: 12, color: '#efe5d6', z: 0 },
            { id: 't2', x: 14, y: 8, w: 22, h: 12, color: '#efe5d6', z: 0 },
            { id: 't3', x: 60, y: 8, w: 22, h: 12, color: '#efe5d6', z: 0 },
            // Теплая печка/самовар в углу
            { id: 'stove', x: -72, y: 12, w: 14, h: 18, color: '#382a2c', z: 0 },
            { id: 'fire', x: -72, y: 10, w: 6, h: 6, color: '#ff8a3d', z: 1 },
            // Проход дальше (в плацкарт — Сцена 3)
            { id: 'next_door', x: 92, y: -6, w: 8, h: 24, color: '#8f6c47', z: -1, anchor: [0.5, 0.5] },
        ],
        hotspots: [
            { id: 'dining_glass', label: 'Знакомый стакан', x: -36, y: -2 },
            { id: 'dining_menu', label: 'Меню на столике', x: 14, y: -2 },
            { id: 'to_platzkart', label: 'Дальше по поезду', x: 80, y: -6 },
        ],
        npcs: [],
    },
}
