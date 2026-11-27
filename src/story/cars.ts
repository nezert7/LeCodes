import type { CarId } from '../state'

export type Rect = {
    x: number
    y: number
    w: number
    h: number
}

export type PropDef = {
    id: string
    x: number
    y: number
    w: number
    h: number
    color: string
    accentColor?: string
    accentOffsetY?: number
    accentH?: number
    solid?: boolean
    z?: number
}

export type HotspotDef = {
    id: string
    label: string
    x: number
    y: number
    radius?: number
    dialogueId: string
}

export type NpcDef = {
    id: string
    sheet: 'conductor'
    x: number
    y: number
    direction: 'S' | 'W' | 'E' | 'N'
    solid?: boolean
}

export type CarDef = {
    id: CarId
    title: string
    subtitle: string
    bgColor: string
    skyTop: string
    skyBottom: string
    wallColor: string
    wallTrim: string
    floorColor: string
    carpetColor: string
    width: number
    height: number
    spawn: [number, number]
    windowsX: number[]
    props: PropDef[]
    hotspots: HotspotDef[]
    npcs: NpcDef[]
}

export const CARS: Record<CarId, CarDef> = {
    coupe: {
        id: 'coupe',
        title: 'Вагон № ? · Купе',
        subtitle: 'Тихий стук колёс. За окном не кончается закат.',
        bgColor: '#0e0a12',
        skyTop: '#d46a34',
        skyBottom: '#f7c552',
        wallColor: '#4c2d20',
        wallTrim: '#2d1912',
        floorColor: '#3a241b',
        carpetColor: '#7b2824',
        width: 96,
        height: 64,
        spawn: [-18, -6],
        windowsX: [0],
        props: [
            // Нижняя полка слева, где проснулся герой
            { id: 'bed', x: -34, y: 2, w: 22, h: 36, color: '#5c3c2e', accentColor: '#c9bfa8', accentOffsetY: 12, accentH: 10, solid: true },
            // Столик под окном
            { id: 'table', x: 2, y: 12, w: 24, h: 12, color: '#6b4229', accentColor: '#d9ccb4', accentOffsetY: 3, accentH: 4, solid: true },
            // Стакан чая в подстаканнике
            { id: 'tea_prop', x: -3, y: 15, w: 4, h: 6, color: '#a89f91', accentColor: '#d47f2a', accentOffsetY: 1, accentH: 3, z: 1 },
            // Странный затёртый билет
            { id: 'ticket_prop', x: 7, y: 14, w: 6, h: 4, color: '#efe1bd', accentColor: '#8c6d46', accentOffsetY: 0, accentH: 1, z: 1 },
            // Правая полка со старой газетой
            { id: 'right_bunk', x: 34, y: 2, w: 22, h: 36, color: '#5c3c2e', accentColor: '#913831', accentOffsetY: -2, accentH: 20, solid: true },
            { id: 'paper_prop', x: 32, y: 6, w: 9, h: 7, color: '#d8d0be', accentColor: '#5c584e', accentOffsetY: 0, accentH: 2, z: 1 },
            // Дверь купе внизу + зеркало на ней
            { id: 'door_frame', x: 2, y: -30, w: 20, h: 6, color: '#2b1710' },
            { id: 'mirror_glass', x: 2, y: -28, w: 12, h: 4, color: '#9bb5bf', accentColor: '#d9e7ec', accentOffsetY: 0, accentH: 2, z: 1 },
        ],
        hotspots: [
            { id: 'ticket', label: 'Билет', x: 8, y: 4, radius: 20, dialogueId: 'coupe_ticket' },
            { id: 'tea', label: 'Стакан чая', x: -6, y: 4, radius: 18, dialogueId: 'coupe_tea' },
            { id: 'newspaper', label: 'Газета', x: 22, y: 2, radius: 20, dialogueId: 'coupe_newspaper' },
            { id: 'mirror', label: 'Зеркало на двери', x: 2, y: -22, radius: 22, dialogueId: 'coupe_mirror' },
        ],
        npcs: [],
    },

    corridor: {
        id: 'corridor',
        title: 'Коридор вагона',
        subtitle: 'Все купе заперты. Впереди стоит кто-то в белой форме.',
        bgColor: '#0c0910',
        skyTop: '#c45b2c',
        skyBottom: '#f2b84b',
        wallColor: '#45281c',
        wallTrim: '#26140e',
        floorColor: '#362119',
        carpetColor: '#7a2522',
        width: 180,
        height: 44,
        spawn: [-68, -4],
        windowsX: [-54, -18, 18, 54],
        props: [
            // Закрытые двери соседних купе по нижней стене
            { id: 'closed_1', x: -50, y: -20, w: 18, h: 5, color: '#2b160f' },
            { id: 'closed_2', x: -8, y: -20, w: 18, h: 5, color: '#2b160f' },
            { id: 'closed_3', x: 34, y: -20, w: 18, h: 5, color: '#2b160f' },
            // Дверь в вагон-ресторан справа
            { id: 'dining_door', x: 86, y: -2, w: 6, h: 22, color: '#8f5f30', accentColor: '#f5cb5c', accentOffsetY: 2, accentH: 6 },
        ],
        hotspots: [
            { id: 'locked_coupe', label: 'Запертое купе', x: -8, y: -12, radius: 18, dialogueId: 'corridor_locked' },
            { id: 'conductor', label: 'Проводница', x: 52, y: -4, radius: 24, dialogueId: 'conductor_intro' },
            { id: 'to_dining', label: 'В вагон-ресторан', x: 78, y: -2, radius: 20, dialogueId: 'door_to_dining' },
        ],
        npcs: [
            { id: 'conductor', sheet: 'conductor', x: 56, y: -4, direction: 'W', solid: true },
        ],
    },

    dining: {
        id: 'dining',
        title: 'Вагон-ресторан · Детство',
        subtitle: 'Пахнет тёплым молоком, сахаром и чем-то забыто-родным.',
        bgColor: '#120b0c',
        skyTop: '#df7b35',
        skyBottom: '#ffe07d',
        wallColor: '#5c3422',
        wallTrim: '#331b11',
        floorColor: '#45281c',
        carpetColor: '#8c3127',
        width: 170,
        height: 62,
        spawn: [-68, -4],
        windowsX: [-48, 0, 48],
        props: [
            // Столики с белыми скатертями
            { id: 'dining_table_1', x: -24, y: 12, w: 22, h: 14, color: '#6b3e26', accentColor: '#f2e8d5', accentOffsetY: 2, accentH: 8, solid: true },
            { id: 'dining_table_2', x: 24, y: 12, w: 22, h: 14, color: '#6b3e26', accentColor: '#f2e8d5', accentOffsetY: 2, accentH: 8, solid: true },
            { id: 'dining_table_3', x: -24, y: -16, w: 22, h: 14, color: '#6b3e26', accentColor: '#f2e8d5', accentOffsetY: 2, accentH: 8, solid: true },
            { id: 'dining_table_4', x: 24, y: -16, w: 22, h: 14, color: '#6b3e26', accentColor: '#f2e8d5', accentOffsetY: 2, accentH: 8, solid: true },
            // Тёплая лампа и меню на столе №2
            { id: 'menu_card', x: 24, y: 15, w: 6, h: 5, color: '#f7d88b', accentColor: '#7a2522', accentOffsetY: 0, accentH: 2, z: 1 },
            // Дверь дальше — в Плацкарт (Сцена 3)
            { id: 'next_door', x: 81, y: -2, w: 6, h: 22, color: '#6e4526', accentColor: '#f5b041', accentOffsetY: 2, accentH: 6 },
        ],
        hotspots: [
            { id: 'glasses', label: 'Знакомые стаканы', x: -24, y: 1, radius: 22, dialogueId: 'dining_glasses' },
            { id: 'menu', label: 'Меню на столике', x: 24, y: 1, radius: 22, dialogueId: 'dining_menu' },
            { id: 'to_platzkart', label: 'Дальше в плацкарт', x: 74, y: -2, radius: 20, dialogueId: 'door_to_platzkart' },
        ],
        npcs: [],
    },
}
