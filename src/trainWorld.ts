import {
  ART,
  cabFireSheet,
  cabSmokeSheet,
  cabWheelsSheet,
  exclSheet,
  mirrorFogSheet,
  wheelsSheet,
  type MoodId,
} from './art'
import { PLAYER, TRAIN } from './config'
import { PlayerView } from './player'
import { conductorSheet, heroYoungSheet } from './sprites'
import { CAR_ORDER, SCENES, type CarId } from './story/scenes'

type ParallaxLayer = {
  nodes: Sprite[]
  offset: number
  speed: number
}

type SteamPuff = {
  sprite: Sprite
  baseY: number
  phase: number
}

const PARALLAX_SPEEDS = [0, 5, 10, 20, 26, 36, 44, 72, 125]
const BG_TILE_W = 640
const MAX_MARKERS = 6

export class TrainWorld extends System<'trainWorld', Scene2D> {
  static after = [PlayerView]

  speedFactor = 1

  private worldRoot: Node2D | null = null
  private carContainer: Node2D | null = null
  private topBar: Sprite | null = null
  private bottomBar: Sprite | null = null

  private moodGroups = {} as Record<MoodId, Node2D>
  private moodLayers = {} as Record<MoodId, ParallaxLayer[]>
  private activeMood: MoodId = 'night'
  private prevMood: MoodId | null = null
  private moodBlend = 1

  private activeCarId: CarId = 'coupe'
  private dimOverlays = {} as Record<CarId, Sprite>
  private wheelAnims: Array<Sprite & { anim: SpriteAnimation }> = []
  private ticketSprite: Sprite | null = null
  private mirrorSprite: (Sprite & { anim: SpriteAnimation }) | null = null
  private conductors: Partial<Record<CarId, { sprite: Sprite & { anim: SpriteAnimation }; homeX: number }>> = {}
  private blinkSprites: Sprite[] = []
  private steamPuffs: SteamPuff[] = []

  private markerPool: Array<Sprite & { anim: SpriteAnimation }> = []
  private markerBaseY: number[] = []
  private elapsed = 0

  buildTrain(): void {
    const root = new Node2D()
    const trainRoot = new Node2D()
    this.worldRoot = root
    this.carContainer = trainRoot
    root.add(trainRoot)

    const addRect = (
      parent: Node2D,
      w: number,
      h: number,
      x: number,
      y: number,
      color: string,
      priority: number,
      z: number,
      anchor: [number, number] = [0.5, 0.5],
      opacity = 1,
    ): Sprite => {
      const sp = new Sprite({ size: [w, h], color, position: [x, y], anchor, renderPriority: priority })
      sp.z = z
      if (opacity < 1) sp.opacity = opacity
      parent.add(sp)
      return sp
    }

    const addTex = (
      parent: Node2D,
      texture: Texture2D,
      x: number,
      y: number,
      priority: number,
      z: number,
      opacity = 1,
    ): Sprite => {
      const sp = new Sprite({ texture, position: [x, y], anchor: [0.5, 0.5], renderPriority: priority })
      sp.z = z
      if (opacity < 1) sp.opacity = opacity
      parent.add(sp)
      return sp
    }

    this.topBar = addRect(root, 1400, 120, 0, 148, SCENES.coupe.bgTopColor, 0, -20)
    this.bottomBar = addRect(root, 1400, 120, 0, -148, SCENES.coupe.bgBottomColor, 0, -20)

    const moodKeys: MoodId[] = ['night', 'sunset', 'dusk', 'white']
    for (const m of moodKeys) {
      const group = new Node2D()
      group.visible = m === this.activeMood
      const layers: ParallaxLayer[] = []

      ART.moods[m].layers.forEach((tex, idx) => {
        const speed = PARALLAX_SPEEDS[idx] ?? 0
        const priority = idx <= 7 ? 0 : 1
        const z = -10 + idx
        const nodes: Sprite[] = []
        for (let t = -1; t <= 1; t++) {
          nodes.push(addTex(group, tex, t * BG_TILE_W, 0, priority, z))
        }
        layers.push({ nodes, offset: 0, speed })
      })

      root.add(group)
      this.moodGroups[m] = group
      this.moodLayers[m] = layers
    }

    const carY = TRAIN.carCenterY
    const carW = TRAIN.carWidth
    const gap = TRAIN.couplerGap

    const addCoupler = (cx: number): void => {
      addRect(trainRoot, gap, 62, cx, carY - 2, '#1c1f29', 2, -2)
      addRect(trainRoot, gap - 2, 58, cx, carY - 2, '#2d3242', 2, -1.8)
      addRect(trainRoot, 2, 58, cx - 2, carY - 2, '#141720', 2, -1.6)
      addRect(trainRoot, 2, 58, cx + 2, carY - 2, '#141720', 2, -1.6)
      addRect(trainRoot, gap + 4, 4, cx, carY - 31, '#e8c456', 2, -1.5)
      addRect(trainRoot, gap + 4, 2, cx, carY - 33, '#141720', 2, -1.4)
    }

    // Два хвостовых вагона слева от Купе (своя графика tail_car.png + красный фонарь)
    for (const idx of [-1, -2]) {
      const cx = idx * TRAIN.stepX
      addCoupler(cx + carW / 2 + gap / 2)
      addTex(trainRoot, ART.car.tail, cx, carY, 2, 0)
      const w = wheelsSheet.make('wheels', { position: [cx, carY], clip: 'roll', renderPriority: 2, z: 1 })
      trainRoot.add(w)
      this.wheelAnims.push(w)
      addRect(trainRoot, carW, TRAIN.carHeight - 10, cx, carY + 3, '#0b0e18', 2, 2, [0.5, 0.5], 0.32)
    }

    // Все 7 сюжетных вагонов в единой сцепке
    CAR_ORDER.forEach((carId, index) => {
      const def = SCENES[carId]
      const cx = def.centerX

      if (index > 0) {
        addCoupler(cx - carW / 2 - gap / 2)
      }

      if (carId === 'coupe') {
        addTex(trainRoot, ART.car.shell, cx, carY, 3, 0)
        addTex(trainRoot, ART.car.furniture, cx, carY, 3, 1)
        addTex(trainRoot, ART.car.tea, cx, carY, 3, 2)
        addTex(trainRoot, ART.car.newspaper, cx, carY, 3, 2)
        this.ticketSprite = addTex(trainRoot, ART.car.ticket, cx, carY, 3, 2)
        const fog = mirrorFogSheet.make('fog', {
          position: [cx, carY],
          clip: 'shimmer',
          renderPriority: 3,
          z: 2.5,
        })
        trainRoot.add(fog)
        this.mirrorSprite = fog
      } else if (carId === 'corridor') {
        addTex(trainRoot, ART.car.corridor, cx, carY, 3, 0)
      } else if (carId === 'dining') {
        addTex(trainRoot, ART.car.dining, cx, carY, 3, 0)
      } else if (carId === 'platzkart') {
        addTex(trainRoot, ART.car.platzkart, cx, carY, 3, 0)
      } else if (carId === 'factory') {
        addTex(trainRoot, ART.car.factory, cx, carY, 3, 0)
      } else if (carId === 'vestibule') {
        addTex(trainRoot, ART.car.vestibule, cx, carY, 3, 0)
      } else if (carId === 'cab') {
        addTex(trainRoot, ART.car.cab, cx, carY, 3, 0)
        const fire = cabFireSheet.make('fire', { position: [cx, carY], clip: 'burn', renderPriority: 3, z: 1 })
        trainRoot.add(fire)
        const smoke = cabSmokeSheet.make('smoke', {
          position: [cx, carY + 59.5],
          clip: 'puff',
          renderPriority: 3,
          z: 2,
        })
        trainRoot.add(smoke)
      }

      const wheels = (carId === 'cab' ? cabWheelsSheet : wheelsSheet).make('wheels', {
        position: [cx, carY],
        clip: 'roll',
        renderPriority: 3,
        z: 3,
      })
      trainRoot.add(wheels)
      this.wheelAnims.push(wheels)

      if (def.redBlinkLampsX) {
        for (const lx of def.redBlinkLampsX) {
          const glow = addRect(trainRoot, 44, 32, cx + lx, 12, '#ff2626', 3, 2.5, [0.5, 0.5], 0.2)
          this.blinkSprites.push(glow)
        }
      }

      if (def.steamX) {
        def.steamX.forEach((sx, idx) => {
          const puff = addRect(trainRoot, 12, 9, cx + sx, -12, '#dde4ed', 5, 2, [0.5, 0.5], 0.25)
          this.steamPuffs.push({ sprite: puff, baseY: -12, phase: idx * 1.3 })
        })
      }

      for (const npc of def.npcs) {
        const wx = cx + npc.x
        if (npc.kind === 'conductor') {
          const sp = conductorSheet.make('conductor', {
            clip: 'idle',
            direction: npc.direction,
            position: [wx, PLAYER.floorY],
            renderPriority: 4,
            z: 3,
          })
          trainRoot.add(sp)
          this.conductors[carId] = { sprite: sp, homeX: wx }
        } else {
          const sp = heroYoungSheet.make('hero', {
            clip: 'idle',
            direction: npc.direction,
            position: [wx, PLAYER.floorY],
            renderPriority: 4,
            z: 3,
          })
          trainRoot.add(sp)
        }
      }

      const dim = def.isCab
        ? addTex(trainRoot, ART.car.cabDim, cx, carY, 4, 7, 0.38)
        : addRect(trainRoot, carW, TRAIN.carHeight - 10, cx, carY + 3, '#0b0e18', 4, 7, [0.5, 0.5], 0.38)
      dim.opacity = carId === 'coupe' ? 0 : 0.38
      dim.visible = carId !== 'coupe'
      this.dimOverlays[carId] = dim
    })

    // Пул пиксельных восклицательных знаков «!»
    for (let i = 0; i < MAX_MARKERS; i++) {
      const m = exclSheet.make('excl', {
        clip: 'pulse',
        position: [0, 12],
        renderPriority: 6,
        z: 5,
      })
      m.visible = false
      trainRoot.add(m)
      this.markerPool.push(m)
      this.markerBaseY.push(12)
    }

    this.scene.add(root)
    this.setActiveCar('coupe', true)
  }

  setActiveCar(carId: CarId, instant = false): void {
    const def = SCENES[carId]
    this.activeCarId = carId
    this.scene.background = def.bgTopColor
    if (this.topBar) this.topBar.color = def.bgTopColor
    if (this.bottomBar) this.bottomBar.color = def.bgBottomColor

    if (instant) {
      this.activeMood = def.mood
      this.prevMood = null
      this.moodBlend = 1
      for (const m of ['night', 'sunset', 'dusk', 'white'] as MoodId[]) {
        if (!this.moodGroups[m]) continue
        const on = m === def.mood
        this.moodGroups[m].visible = on
        this.setMoodOpacity(m, on ? 1 : 0)
      }
      for (const id of CAR_ORDER) {
        const d = this.dimOverlays[id]
        if (!d) continue
        d.opacity = id === carId ? 0 : 0.38
        d.visible = id !== carId
      }
      return
    }

    if (def.mood !== this.activeMood) {
      this.prevMood = this.activeMood
      this.activeMood = def.mood
      this.moodBlend = 0
      this.moodGroups[this.activeMood].visible = true
      this.setMoodOpacity(this.activeMood, 0)
    }
  }

  private setMoodOpacity(mood: MoodId, alpha: number): void {
    const layers = this.moodLayers[mood]
    if (!layers) return
    for (const layer of layers) {
      for (const node of layer.nodes) node.opacity = alpha
    }
  }

  syncMarkers(points: Array<{ x: number; y?: number }>): void {
    for (let i = 0; i < this.markerPool.length; i++) {
      const m = this.markerPool[i]
      if (i < points.length) {
        const y = points[i].y ?? 12
        this.markerBaseY[i] = y
        m.x = points[i].x
        m.visible = true
      } else {
        m.visible = false
      }
    }
  }

  clearMarkers(): void {
    for (const m of this.markerPool) m.visible = false
  }

  setTicketVisible(visible: boolean): void {
    if (this.ticketSprite) this.ticketSprite.visible = visible
  }

  setMirrorClear(clear: boolean): void {
    if (!this.mirrorSprite) return
    this.mirrorSprite.anim.play(clear ? 'clear' : 'shimmer')
  }

  moveConductorAside(carId: CarId): void {
    const c = this.conductors[carId]
    if (!c) return
    c.sprite.x = c.homeX - 18
    c.sprite.anim.play('idle', 'S')
  }

  resetVisuals(): void {
    this.speedFactor = 1
    this.setTicketVisible(true)
    this.setMirrorClear(false)
    this.clearMarkers()
    for (const carId of ['corridor', 'vestibule'] as CarId[]) {
      const c = this.conductors[carId]
      if (c) {
        c.sprite.x = c.homeX
        c.sprite.anim.play('idle', 'W')
      }
    }
    this.setActiveCar('coupe', true)
  }

  update(dt: number): void {
    this.elapsed += dt
    const sf = Math.max(0, this.speedFactor)
    const camX = this.scene.camera.position.x

    if (this.topBar) this.topBar.x = camX
    if (this.bottomBar) this.bottomBar.x = camX

    // Плавный crossfade времени суток между вагонами
    if (this.prevMood && this.moodBlend < 1) {
      this.moodBlend = Math.min(1, this.moodBlend + dt * 2.0)
      this.setMoodOpacity(this.activeMood, this.moodBlend)
      this.setMoodOpacity(this.prevMood, 1 - this.moodBlend)
      if (this.moodBlend >= 1) {
        this.moodGroups[this.prevMood].visible = false
        this.prevMood = null
      }
    }

    // Плавное снятие/наложение затемнения вагонов при переходе
    const dimT = Math.min(1, dt * 6)
    for (const id of CAR_ORDER) {
      const d = this.dimOverlays[id]
      if (!d) continue
      const target = id === this.activeCarId ? 0 : 0.38
      d.opacity = d.opacity + (target - d.opacity) * dimT
      d.visible = d.opacity > 0.01
    }

    // Прокрутка видимых слоёв параллакса (текущего и уходящего во время fade)
    const moodsToScroll: MoodId[] = this.prevMood ? [this.prevMood, this.activeMood] : [this.activeMood]
    for (const m of moodsToScroll) {
      const layers = this.moodLayers[m]
      if (!layers) continue
      for (const layer of layers) {
        if (layer.speed === 0) {
          layer.nodes[0].x = camX - BG_TILE_W
          layer.nodes[1].x = camX
          layer.nodes[2].x = camX + BG_TILE_W
        } else {
          if (sf > 0.001) layer.offset -= layer.speed * sf * dt
          const phase = ((layer.offset % BG_TILE_W) + BG_TILE_W) % BG_TILE_W
          const centerTile = Math.round((camX - phase) / BG_TILE_W) * BG_TILE_W + phase
          layer.nodes[0].x = centerTile - BG_TILE_W
          layer.nodes[1].x = centerTile
          layer.nodes[2].x = centerTile + BG_TILE_W
        }
      }
    }

    for (const w of this.wheelAnims) w.anim.speed = sf

    if (this.carContainer) {
      if (sf > 0.05) {
        const phase = (this.elapsed * sf) % TRAIN.clackPeriod
        const hit = phase < 0.08 || (phase > 0.22 && phase < 0.30) ? TRAIN.clackAmp * sf : 0
        this.carContainer.y = hit
      } else {
        this.carContainer.y = 0
      }
    }

    const blinkOn = Math.sin(this.elapsed * 5.2) > -0.1
    for (const b of this.blinkSprites) b.visible = blinkOn

    for (const p of this.steamPuffs) {
      const cycle = (this.elapsed * 0.9 + p.phase) % 1
      p.sprite.y = p.baseY + cycle * 26
      p.sprite.visible = cycle < 0.85
    }

    // Мягкое парение всех активных «!»
    for (let i = 0; i < this.markerPool.length; i++) {
      const m = this.markerPool[i]
      if (!m.visible) continue
      m.y = this.markerBaseY[i] + Math.sin(this.elapsed * 4.2 + i * 0.9) * 1.6
    }
  }
}