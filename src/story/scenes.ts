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
  redBlinkLampsX?: number[]
  steamX?: number[]
  hotspots: HotspotDef[]
  npcs: NpcDef[]
  isCab?: boolean
}

export const SCENES: Record<CarId, CarSceneDef> = {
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
    hotspots: [
      { id: 'ticket', label: 'Мятый билет', x: -46, focusY: -6 },
      { id: 'tea', label: 'Стакан чая', x: -8, focusY: -4 },
      { id: 'newspaper', label: 'Газета', x: 12, focusY: -4 },
      { id: 'mirror', label: 'Зеркало на двери', x: 60, focusY: 2 },
    ],
    npcs: [],
  },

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
    hotspots: [
      { id: 'closed_coupe', label: 'Закрытое купе', x: -42, focusY: -2 },
      { id: 'conductor_1', label: 'Проводница', x: 30, focusY: -2, radius: 24 },
      { id: 'to_dining', label: 'Вагон-ресторан', x: 64, focusY: 0 },
    ],
    npcs: [
      { id: 'conductor_corridor', kind: 'conductor', x: 40, direction: 'W' },
    ],
  },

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
    hotspots: [
      { id: 'dining_table', label: 'Накрытый столик', x: 19, focusY: -4, radius: 24 },
      { id: 'to_platzkart', label: 'В плацкарт', x: 66, focusY: 0 },
    ],
    npcs: [],
  },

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
    hotspots: [
      { id: 'cassette', label: 'Кассетный плеер', x: -46, focusY: -4 },
      { id: 'guitar', label: 'Старая гитара', x: 0, focusY: -4 },
      { id: 'photo', label: 'Порванное фото', x: 44, focusY: -4 },
      { id: 'to_factory', label: 'Технический вагон', x: 66, focusY: 0 },
    ],
    npcs: [],
  },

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
    redBlinkLampsX: [-34, 34],
    steamX: [-40, -10, 14, 44],
    hotspots: [
      { id: 'steam_panel', label: 'Паровая панель', x: 0, focusY: -4, radius: 26 },
      { id: 'to_vestibule', label: 'В тихий тамбур', x: 64, focusY: 0 },
    ],
    npcs: [],
  },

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
    hotspots: [
      { id: 'clean_mirror', label: 'Чистое зеркало', x: -24, focusY: -2 },
      { id: 'conductor_5', label: 'Проводница', x: 28, focusY: -2, radius: 24 },
      { id: 'to_cab', label: 'Кабина машиниста', x: 62, focusY: 0 },
    ],
    npcs: [
      { id: 'conductor_vestibule', kind: 'conductor', x: 38, direction: 'W' },
    ],
  },

  cab: {
    id: 'cab',
    centerX: 6 * TRAIN.stepX,
    mood: 'white',
    bgTopColor: '#c3d7e8',
    bgBottomColor: '#b4c9db',
    chapter: 'СЦЕНА 6 · ФИНАЛ',
    title: 'Кабина машиниста',
    subtitle: 'За лобовым стеклом — сплошное мягкое сияние',
    walkMinX: -72,
    walkMaxX: -28,
    spawnX: -62,
    hotspots: [
      { id: 'young_self', label: 'Машинист у пульта', x: -48, focusY: -2, radius: 22 },
      { id: 'brake_lever', label: 'Главный рычаг тормоза', x: -22, focusY: -2, radius: 18 },
    ],
    npcs: [
      { id: 'young_hero', kind: 'young_hero', x: -40, direction: 'W' },
    ],
    isCab: true,
  },
}