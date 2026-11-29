import { ART, mirrorFogSheet, wheelsSheet, type MoodId } from './art'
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

const PARALLAX_SPEEDS = [
    0,    // 0_sky (статичное небо с солнцем/луной следует за камерой)
    5,    // 1_clouds
    10,   // 2_mountains_far
    20,   // 3_mountains_mid
    26,   // 4_fog_back
    36,   // 5_mountains_near
    44,   // 6_fog_front
    72,   // 7_forest
    125,  // 8_viaduct (виадук и шпалы — полная скорость состава)
]

const BG_TILE_W = 640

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

    private dimOverlays = {} as Record<CarId, Sprite>
    private wheelAnims: Array<Sprite & { anim: SpriteAnimation }> = []
    private ticketSprite: Sprite | null = null
    private mirrorSprite: (Sprite & { anim: SpriteAnimation }) | null = null
    private conductors: Partial<Record<CarId, { sprite: Sprite & { anim: SpriteAnimation }; homeX: number }>> = {}
    private blinkSprites: Sprite[] = []
    private steamPuffs: SteamPuff[] = []
    private beacon: Sprite | null = null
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

        // 1. Защитные верхняя и нижняя полосы (следуют за камерой, чтобы на высоких экранах не было пустот)
        this.topBar = addRect(root, 1400, 120, 0, 148, SCENES.coupe.bgTopColor, 0, -20)
        this.bottomBar = addRect(root, 1400, 120, 0, -148, SCENES.coupe.bgBottomColor, 0, -20)

        // 2. Все 4 настроения 9-слойного параллакса (переключаются мгновенно без пересборки узлов)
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

        // Сцепка-гармошка между двумя соседними вагонами
        const addCoupler = (cx: number): void => {
            addRect(trainRoot, gap, 62, cx, carY - 2, '#1c1f29', 2, -2)
            addRect(trainRoot, gap - 2, 58, cx, carY - 2, '#2d3242', 2, -1.8)
            addRect(trainRoot, 2, 58, cx - 2, carY - 2, '#141720', 2, -1.6)
            addRect(trainRoot, 2, 58, cx + 2, carY - 2, '#141720', 2, -1.6)
            addRect(trainRoot, gap + 4, 4, cx, carY - 31, '#e8c456', 2, -1.5)
            addRect(trainRoot, gap + 4, 2, cx, carY - 33, '#141720', 2, -1.4)
        }

        // 3. Два декоративных хвостовых вагона слева от Купе (поезд уходит за край экрана)
        for (const idx of [-1, -2]) {
            const cx = idx * TRAIN.stepX
            addCoupler(cx + carW / 2 + gap / 2)
            addTex(trainRoot, ART.car.shell, cx, carY, 2, 0)
            addTex(trainRoot, ART.car.furniture, cx, carY, 2, 0.5)
            const w = wheelsSheet.make('wheels', { position: [cx, carY], clip: 'roll', renderPriority: 2, z: 1 })
            trainRoot.add(w)
            this.wheelAnims.push(w)
            addRect(trainRoot, carW, TRAIN.carHeight - 10, cx, carY + 3, '#0b0e18', 2, 2, [0.5, 0.5], 0.42)
        }

        // 4. Все 7 сюжетных вагонов в единой сцепке вдоль оси X
        CAR_ORDER.forEach((carId, index) => {
            const def = SCENES[carId]
            const cx = def.centerX

            if (index > 0) {
                addCoupler(cx - carW / 2 - gap / 2)
            }

            if (carId === 'dining') {
                addTex(trainRoot, ART.car.dining, cx, carY, 3, 0)
            } else {
                addTex(trainRoot, ART.car.shell, cx, carY, 3, 0)
                if (carId === 'coupe') {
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
                }
            }

            // Анимированные колёса каждого вагона
            const wheels = wheelsSheet.make('wheels', {
                position: [cx, carY],
                clip: 'roll',
                renderPriority: 3,
                z: 3,
            })
            trainRoot.add(wheels)
            this.wheelAnims.push(wheels)

            // Цветовая тонировка атмосферы вагона
            if (def.tintColor && def.tintOpacity) {
                addRect(trainRoot, carW - 14, 58, cx, carY + 5, def.tintColor, 3, 0.6, [0.5, 0.5], def.tintOpacity)
            }

            // Сюжетные детали интерьера
            for (const p of def.extraProps) {
                addRect(trainRoot, p.w, p.h, cx + p.x, p.y, p.color, 3, p.z ?? 1.5, [0.5, 1])
            }

            // Мигающий красный аварийный свет и клубы пара (Сцена 4: Завод)
            if (def.redBlinkLampsX) {
                for (const lx of def.redBlinkLampsX) {
                    addRect(trainRoot, 6, 3, cx + lx, 22, '#ff4d4d', 3, 3)
                    const glow = addRect(trainRoot, 42, 30, cx + lx, 10, '#ff2626', 3, 2.5, [0.5, 0.5], 0.24)
                    this.blinkSprites.push(glow)
                }
            }

            if (def.steamX) {
                def.steamX.forEach((sx, idx) => {
                    const puff = addRect(trainRoot, 12, 9, cx + sx, -12, '#dde4ed', 5, 2, [0.5, 0.5], 0.28)
                    this.steamPuffs.push({ sprite: puff, baseY: -12, phase: idx * 1.3 })
                })
            }

            // Свет лобового стекла и прожектора в финальной кабине (Сцена 6)
            if (def.isCab) {
                addRect(trainRoot, 20, 44, cx + carW / 2 + 8, carY + 4, '#ffffff', 5, 2, [0.5, 0.5], 0.55)
                addRect(trainRoot, 150, 64, cx + carW / 2 + 82, carY + 4, '#ffffff', 5, 1.5, [0.5, 0.5], 0.28)
            }

            // NPC внутри вагона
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

            // Лёгкое затемнение неактивных соседних вагонов (снимается, как только герой входит внутрь)
            const dim = addRect(trainRoot, carW, TRAIN.carHeight - 10, cx, carY + 3, '#0b0e18', 4, 7, [0.5, 0.5], 0.36)
            dim.visible = carId !== 'coupe'
            this.dimOverlays[carId] = dim
        })

        // 5. Золотой маркер-ромб над ближайшим интерактивным объектом
        this.beacon = addRect(trainRoot, 4, 4, 0, 10, '#ffd166', 6, 5, [0.5, 0.5], 0.92)
        this.beacon.rotation = 45
        this.beacon.visible = false

        this.scene.add(root)
        this.setActiveCar('coupe')
    }

    setActiveCar(carId: CarId): void {
        const def = SCENES[carId]
        this.activeMood = def.mood
        this.scene.background = def.bgTopColor

        if (this.topBar) this.topBar.color = def.bgTopColor
        if (this.bottomBar) this.bottomBar.color = def.bgBottomColor

        const moodKeys: MoodId[] = ['night', 'sunset', 'dusk', 'white']
        for (const m of moodKeys) {
            if (this.moodGroups[m]) {
                this.moodGroups[m].visible = m === this.activeMood
            }
        }

        for (const id of CAR_ORDER) {
            if (this.dimOverlays[id]) {
                this.dimOverlays[id].visible = id !== carId
            }
        }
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
        for (const carId of ['corridor', 'vestibule'] as CarId[]) {
            const c = this.conductors[carId]
            if (c) {
                c.sprite.x = c.homeX
                c.sprite.anim.play('idle', 'W')
            }
        }
        this.setActiveCar('coupe')
    }

    setBeacon(worldX: number | null, y = 10): void {
        if (!this.beacon) return
        if (worldX === null) {
            this.beacon.visible = false
            return
        }
        this.beacon.visible = true
        this.beacon.position = [worldX, y]
    }

    update(dt: number): void {
        this.elapsed += dt
        const sf = Math.max(0, this.speedFactor)
        const camX = this.scene.camera.position.x

        // Защитные верхняя и нижняя полосы всегда под камерой
        if (this.topBar) this.topBar.x = camX
        if (this.bottomBar) this.bottomBar.x = camX

        // Бесшовный параллакс вокруг текущей позиции камеры вдоль всего состава
        const activeLayers = this.moodLayers[this.activeMood]
        if (activeLayers) {
            for (const layer of activeLayers) {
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

        // Скорость вращения пиксель-арт колёс зависит от хода поезда
        for (const w of this.wheelAnims) {
            w.anim.speed = sf
        }

        // Ритм «clack-clack» — лёгкое покачивание состава на стыках рельсов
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
        for (const b of this.blinkSprites) {
            b.visible = blinkOn
        }

        for (const p of this.steamPuffs) {
            const cycle = (this.elapsed * 0.9 + p.phase) % 1
            p.sprite.y = p.baseY + cycle * 26
            p.sprite.visible = cycle < 0.85
        }

        if (this.beacon && this.beacon.visible) {
            this.beacon.y += Math.sin(this.elapsed * 6) * 0.04
        }
    }
}
