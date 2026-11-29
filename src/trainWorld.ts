import { PLAYER, TRAIN } from './config'
import { conductorSheet, heroYoungSheet } from './sprites'
import { SCENES, type CarId, type CarSceneDef } from './story/scenes'

type ScrollSprite = {
    sprite: Sprite
    minX: number
    maxX: number
    speed: number
}

type SteamPuff = {
    sprite: Sprite
    baseY: number
    phase: number
}

export class TrainWorld extends System<'trainWorld', Scene2D> {
    currentScene: CarSceneDef = SCENES.coupe
    speedFactor = 1         // 1 = полный ход; плавно падает до 0 при торможении в Сцене 6

    private worldRoot: Node2D | null = null
    private carContainer: Node2D | null = null
    private scrollers: ScrollSprite[] = []
    private blinkSprites: Sprite[] = []
    private steamPuffs: SteamPuff[] = []
    private conductorSprite: (Sprite & { anim: SpriteAnimation }) | null = null
    private beacon: Sprite | null = null
    private elapsed = 0

    loadScene(carId: CarId, conductorMovedAside = false): CarSceneDef {
        this.clear()

        const def = SCENES[carId]
        this.currentScene = def
        this.scene.background = def.skyBands[0]

        const root = new Node2D()
        const car = new Node2D()
        this.worldRoot = root
        this.carContainer = car
        root.add(car)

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
        ): Sprite => {
            const sp = new Sprite({ size: [w, h], color, position: [x, y], anchor, renderPriority: priority })
            sp.z = z
            parent.add(sp)
            return sp
        }

        // 1. Многослойное небо (широкое и высокое, чтобы не было чёрной пустоты ни на ПК, ни на телефоне)
        const skyW = 560
        addRect(root, skyW, 90, 0, 82, def.skyBands[0], 0, -10)
        addRect(root, skyW, 46, 0, 26, def.skyBands[1], 0, -9)
        addRect(root, skyW, 38, 0, -4, def.skyBands[2], 0, -8)
        addRect(root, skyW, 130, 0, -82, def.skyBands[3], 0, -7)

        // 2. Бегущие за окном силуэты деревьев и телеграфных столбов (параллакс)
        for (let i = 0; i < 10; i++) {
            const x = -220 + i * 48
            const treeH = 26 + (i % 3) * 14
            const treeW = 14 + (i % 2) * 8
            const sp = addRect(root, treeW, treeH, x, -16, def.treeColor, 0, -5, [0.5, 0])
            this.scrollers.push({ sprite: sp, minX: -240, maxX: 240, speed: TRAIN.treeSpeed * 0.75 })
        }
        for (let i = 0; i < 6; i++) {
            const x = -220 + i * 84
            const pole = addRect(root, 3, 52, x, -18, def.poleColor, 0, -4, [0.5, 0])
            this.scrollers.push({ sprite: pole, minX: -240, maxX: 240, speed: TRAIN.treeSpeed * 1.15 })
        }

        // 3. Железнодорожный мост, рельсы и бегущие шпалы под поездом
        addRect(root, skyW, 6, 0, -25, def.bridgeColor, 1, -3)
        addRect(root, skyW, 4, 0, -34, def.bridgeColor, 1, -3)
        for (let x = -200; x <= 200; x += 68) {
            addRect(root, 8, 90, x, -78, def.bridgeColor, 1, -4)
        }
        for (let i = 0; i < 18; i++) {
            const x = -220 + i * 26
            const tie = addRect(root, 7, 3, x, -23, def.shellColor, 1, -2)
            this.scrollers.push({ sprite: tie, minX: -230, maxX: 230, speed: TRAIN.railSpeed })
        }

        // 4. Соседние вагоны и сцепки по бокам — ощущение настоящего длинного состава
        const halfW = def.width / 2
        if (def.showAdjacentLeft) {
            addRect(car, 14, 4, -halfW - 7, -14, '#090a0f', 2, -2) // сцепка
            addRect(car, 72, 46, -halfW - 48, 5, def.shellColor, 2, -1)
            addRect(car, 22, 16, -halfW - 34, 8, def.skyBands[2], 2, 0)
        }
        if (def.showAdjacentRight) {
            addRect(car, 14, 4, halfW + 7, -14, '#090a0f', 2, -2)
            addRect(car, 72, 46, halfW + 48, 5, def.shellColor, 2, -1)
            addRect(car, 22, 16, halfW + 34, 8, def.skyBands[2], 2, 0)
        }

        // 5. Корпус вагона в разрезе (крыша, нижняя рама, колёсные тележки)
        addRect(car, def.width + 8, 7, 0, 26, def.shellColor, 3, 2)        // крыша
        addRect(car, def.width - 6, 3, 0, 30, def.shellColor, 3, 2)        // верх крыши
        addRect(car, def.width + 8, 8, 0, -16, def.shellColor, 3, 2)       // рама
        addRect(car, 6, 46, -halfW - 2, 5, def.shellColor, 3, 3)           // левая стенка
        addRect(car, 6, 46, halfW + 2, 5, def.shellColor, 3, 3)            // правая стенка

        // Колёса и тележки
        const wheelOffsets = [-halfW + 18, -halfW + 32, halfW - 32, halfW - 18]
        for (const wx of wheelOffsets) {
            addRect(car, 9, 9, wx, -21, '#0c0d12', 2, 1)
            addRect(car, 4, 4, wx, -21, '#4c5261', 2, 2)
        }

        // 6. Задняя стена вагона (разбита вокруг окон, чтобы через окна было видно живое небо!)
        addRect(car, def.width, 10, 0, 20, def.wallColor, 2, -2)           // верхняя полоса стены над окнами
        addRect(car, def.width, 14, 0, -5, def.wallPanelColor, 2, -2)      // нижняя панель стены под окнами
        addRect(car, def.width, 4, 0, PLAYER.floorY - 1, def.floorColor, 3, 1) // пол
        addRect(car, def.width - 12, 2, 0, PLAYER.floorY, def.carpetColor, 3, 2)

        // Простенки между окнами
        const sortedWins = [...def.windows].sort((a, b) => a.x - b.x)
        let cursorX = -halfW
        for (const win of sortedWins) {
            const winL = win.x - win.w / 2
            const winR = win.x + win.w / 2
            if (winL > cursorX) {
                const segW = winL - cursorX
                addRect(car, segW, 24, cursorX + segW / 2, 9, def.wallColor, 2, -2)
            }
            // Рама окна
            addRect(car, win.w + 2, 2, win.x, 16, def.shellColor, 2, -1)
            addRect(car, win.w + 2, 2, win.x, 0, def.shellColor, 2, -1)
            addRect(car, 2, win.h, winL, 8, def.shellColor, 2, -1)
            addRect(car, 2, win.h, winR, 8, def.shellColor, 2, -1)
            cursorX = winR
        }
        if (cursorX < halfW) {
            const segW = halfW - cursorX
            addRect(car, segW, 24, cursorX + segW / 2, 9, def.wallColor, 2, -2)
        }

        // 7. Силуэты пассажиров за столиками (для Сцены 2 — отсылка к референсу!)
        if (def.silhouettesX) {
            for (const sx of def.silhouettesX) {
                addRect(car, 8, 12, sx, -12, '#140c0a', 3, 0, [0.5, 0])
                addRect(car, 6, 6, sx, 0, '#140c0a', 3, 0, [0.5, 0])
            }
        }

        // 8. Интерьерные предметы и детали
        for (const p of def.props) {
            addRect(car, p.w, p.h, p.x, p.y, p.color, 3, p.z ?? 1, [0.5, 0])
        }

        // 9. Лампы и мягкие световые ореолы
        for (const l of def.lamps) {
            addRect(car, 6, 3, l.x, l.y, l.color, 5, 1)
            const glow = addRect(car, l.glowSize, l.glowSize * 0.72, l.x, l.y - 8, l.glowColor, 5, 0)
            if (l.blink) this.blinkSprites.push(glow)
        }

        // 10. Клубы пара для технического вагона (Сцена 4)
        if (def.steamX) {
            def.steamX.forEach((sx, idx) => {
                const puff = addRect(car, 10, 8, sx, -6, '#d9e0e844', 5, 2)
                this.steamPuffs.push({ sprite: puff, baseY: -6, phase: idx * 1.4 })
            })
        }

        // 11. NPC (Проводница / Молодой ГГ в кабине)
        for (const npc of def.npcs) {
            if (npc.kind === 'conductor') {
                const cx = conductorMovedAside ? npc.x - 14 : npc.x
                const sp = conductorSheet.make('conductor', {
                    clip: 'idle',
                    direction: conductorMovedAside ? 'S' : npc.direction,
                    position: [cx, PLAYER.floorY],
                })
                sp.renderPriority = 4
                sp.z = 3
                this.conductorSprite = sp
                car.add(sp)
            } else {
                const sp = heroYoungSheet.make('hero', {
                    clip: 'idle',
                    direction: npc.direction,
                    position: [npc.x, PLAYER.floorY],
                })
                sp.renderPriority = 4
                sp.z = 3
                car.add(sp)
            }
        }

        // 12. Золотой пиксель-индикатор «?» над ближайшей точкой интереса
        this.beacon = addRect(car, 6, 6, 0, 14, '#ffd166', 6, 5)
        this.beacon.visible = false

        this.scene.add(root)
        return def
    }

    moveConductorAside(): void {
        if (!this.conductorSprite) return
        this.conductorSprite.x -= 14
        this.conductorSprite.anim.play('idle', 'S')
    }

    setBeacon(x: number | null, y = 14): void {
        if (!this.beacon) return
        if (x === null) {
            this.beacon.visible = false
            return
        }
        this.beacon.visible = true
        this.beacon.position = [x, y]
    }

    update(dt: number): void {
        this.elapsed += dt
        const sf = Math.max(0, this.speedFactor)

        // Пролёт деревьев, столбов и шпал за окном
        if (sf > 0.001) {
            for (const s of this.scrollers) {
                s.sprite.x -= s.speed * sf * dt
                if (s.sprite.x < s.minX) s.sprite.x = s.maxX
            }
        }

        // Ритм «clack-clack» — лёгкое покачивание вагона на стыках рельсов
        if (this.carContainer) {
            if (sf > 0.05) {
                const phase = (this.elapsed * sf) % TRAIN.clackPeriod
                const hit = (phase < 0.08 || (phase > 0.22 && phase < 0.30)) ? TRAIN.clackAmp * sf : 0
                this.carContainer.y = hit
            } else {
                this.carContainer.y = 0
            }
        }

        // Мигающий аварийный свет в Техническом вагоне
        const blinkOn = Math.sin(this.elapsed * 5.2) > -0.1
        for (const b of this.blinkSprites) {
            b.visible = blinkOn
        }

        // Поднимающийся пар в Техническом вагоне
        for (const p of this.steamPuffs) {
            const cycle = (this.elapsed * 0.9 + p.phase) % 1
            p.sprite.y = p.baseY + cycle * 24
            p.sprite.visible = cycle < 0.85
        }

        // Пульсация маячка над активной точкой
        if (this.beacon && this.beacon.visible) {
            this.beacon.y += Math.sin(this.elapsed * 6) * 0.05
        }
    }

    private clear(): void {
        if (this.worldRoot) {
            this.scene.remove(this.worldRoot)
            this.worldRoot.destroy()
        }
        this.worldRoot = null
        this.carContainer = null
        this.scrollers = []
        this.blinkSprites = []
        this.steamPuffs = []
        this.conductorSprite = null
        this.beacon = null
    }
}
