import { PLAYER, TRAIN } from './config'
import { conductorSheet, heroYoungSheet } from './sprites'
import { SCENES, type CarId, type CarSceneDef } from './story/scenes'

type ScrollSprite = {
    node: Node2D
    minX: number
    maxX: number
    speed: number
}

type SteamPuff = {
    sprite: Sprite
    baseY: number
    phase: number
}

function parseColorAlpha(hex: string): { rgb: string; alpha: number } {
    if (hex.startsWith('#') && hex.length === 9) {
        const rgb = hex.slice(0, 7)
        const alpha = parseInt(hex.slice(7, 9), 16) / 255
        return { rgb, alpha }
    }
    return { rgb: hex, alpha: 1 }
}

export class TrainWorld extends System<'trainWorld', Scene2D> {
    currentScene: CarSceneDef = SCENES.coupe
    speedFactor = 1         // 1 = полный ход; плавно падает до 0 при торможении в Сцене 6

    private worldRoot: Node2D | null = null
    private carContainer: Node2D | null = null
    private scrollers: ScrollSprite[] = []
    private wheelSpokes: Sprite[] = []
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
            opacityOverride?: number,
        ): Sprite => {
            const { rgb, alpha } = parseColorAlpha(color)
            const sp = new Sprite({ size: [w, h], color: rgb, position: [x, y], anchor, renderPriority: priority })
            sp.z = z
            const finalOpacity = opacityOverride ?? alpha
            if (finalOpacity < 1) sp.opacity = finalOpacity
            parent.add(sp)
            return sp
        }

        // Колёсная тележка из двух круглых пиксель-колёс (вращается только спица вокруг своего центра)
        const addBogie = (cx: number): void => {
            addRect(car, 22, 4, cx, -19.5, '#141822', 2, 0.5)
            for (const offset of [-7, 7]) {
                const wx = cx + offset
                const wy = -21
                addRect(car, 9, 5, wx, wy, '#0c0d12', 2, 1)
                addRect(car, 5, 9, wx, wy, '#0c0d12', 2, 1)
                addRect(car, 7, 7, wx, wy, '#0c0d12', 2, 1)
                addRect(car, 5, 5, wx, wy, '#4c5261', 2, 2)
                const spoke = addRect(car, 6, 1.5, wx, wy, '#8e98ad', 2, 3)
                this.wheelSpokes.push(spoke)
            }
        }

        // 1. Многослойное небо
        const skyW = 620
        addRect(root, skyW, 100, 0, 86, def.skyBands[0], 0, -10)
        addRect(root, skyW, 46, 0, 26, def.skyBands[1], 0, -9)
        addRect(root, skyW, 38, 0, -4, def.skyBands[2], 0, -8)
        addRect(root, skyW, 140, 0, -86, def.skyBands[3], 0, -7)

        // 2. Дальний параллакс (холмы)
        for (let i = 0; i < 8; i++) {
            const hill = addRect(root, 72 + (i % 3) * 20, 34 + (i % 3) * 10, -240 + i * 74, -18, def.treeColor, 0, -6, [0.5, 1], 0.45)
            this.scrollers.push({ node: hill, minX: -280, maxX: 280, speed: TRAIN.treeSpeed * 0.35 })
        }

        // 3. Средний параллакс: деревья за окнами
        for (let i = 0; i < 11; i++) {
            const tree = new Node2D()
            tree.position = [-260 + i * 52, -18]
            const h = 38 + (i % 3) * 10
            const crownW = 18 + (i % 2) * 8
            addRect(tree, 4, h * 0.55, 0, 0, def.poleColor, 0, -5, [0.5, 1])
            addRect(tree, crownW, h * 0.6, 0, h * 0.35, def.treeColor, 0, -4.5, [0.5, 1])
            root.add(tree)
            this.scrollers.push({ node: tree, minX: -280, maxX: 280, speed: TRAIN.treeSpeed * 0.85 })
        }

        // 4. Ближний параллакс: телеграфные столбы
        for (let i = 0; i < 6; i++) {
            const pole = new Node2D()
            pole.position = [-250 + i * 96, -24]
            addRect(pole, 3, 66, 0, 0, def.poleColor, 0, -3.5, [0.5, 1])
            addRect(pole, 12, 2, 0, 56, def.poleColor, 0, -3.5, [0.5, 0.5])
            root.add(pole)
            this.scrollers.push({ node: pole, minX: -280, maxX: 280, speed: TRAIN.treeSpeed * 1.45 })
        }

        // 5. Железнодорожный мост, движущиеся опоры и шпалы
        addRect(root, skyW, 5, 0, -25, def.bridgeColor, 1, -3)
        addRect(root, skyW, 4, 0, -33, def.bridgeColor, 1, -3)

        for (let i = 0; i < 9; i++) {
            const pillar = addRect(root, 10, 96, -260 + i * 68, -28, def.bridgeColor, 1, -4, [0.5, 0])
            this.scrollers.push({ node: pillar, minX: -280, maxX: 280, speed: TRAIN.railSpeed })
        }

        for (let i = 0; i < 22; i++) {
            const tie = addRect(root, 6, 3, -260 + i * 25, -23, def.shellColor, 1, -2)
            this.scrollers.push({ node: tie, minX: -270, maxX: 270, speed: TRAIN.railSpeed })
        }

        // 6. Соседние вагоны, сцепки и их колёсные тележки
        const halfW = def.width / 2
        if (def.showAdjacentLeft) {
            addRect(car, 14, 4, -halfW - 7, -14, '#090a0f', 2, -2)
            addRect(car, 72, 46, -halfW - 48, 5, def.shellColor, 2, -1)
            addRect(car, 22, 16, -halfW - 34, 8, def.skyBands[2], 2, 0)
            addBogie(-halfW - 28)
            addBogie(-halfW - 66)
        }
        if (def.showAdjacentRight) {
            addRect(car, 14, 4, halfW + 7, -14, '#090a0f', 2, -2)
            addRect(car, 72, 46, halfW + 48, 5, def.shellColor, 2, -1)
            addRect(car, 22, 16, halfW + 34, 8, def.skyBands[2], 2, 0)
            addBogie(halfW + 28)
            addBogie(halfW + 66)
        }

        // 7. Корпус текущего вагона и его тележки
        addRect(car, def.width + 8, 7, 0, 26, def.shellColor, 3, 2)
        addRect(car, def.width - 6, 3, 0, 30, def.shellColor, 3, 2)
        addRect(car, def.width + 8, 8, 0, -16, def.shellColor, 3, 2)
        addRect(car, 6, 46, -halfW - 2, 5, def.shellColor, 3, 3)
        addRect(car, 6, 46, halfW + 2, 5, def.shellColor, 3, 3)

        addBogie(-halfW + 24)
        addBogie(halfW - 24)

        // 8. Задняя стена вагона (с вырезами под окна)
        addRect(car, def.width, 10, 0, 20, def.wallColor, 2, -2)
        addRect(car, def.width, 14, 0, -5, def.wallPanelColor, 2, -2)
        addRect(car, def.width, 4, 0, PLAYER.floorY - 1, def.floorColor, 3, 1)
        addRect(car, def.width - 12, 2, 0, PLAYER.floorY, def.carpetColor, 3, 2)

        const sortedWins = [...def.windows].sort((a, b) => a.x - b.x)
        let cursorX = -halfW
        for (const win of sortedWins) {
            const winL = win.x - win.w / 2
            const winR = win.x + win.w / 2
            if (winL > cursorX) {
                const segW = winL - cursorX
                addRect(car, segW, 24, cursorX + segW / 2, 9, def.wallColor, 2, -2)
            }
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

        // 9. Силуэты пассажиров за столиками
        if (def.silhouettesX) {
            for (const sx of def.silhouettesX) {
                addRect(car, 8, 12, sx, -12, '#140c0a', 3, 0, [0.5, 1])
                addRect(car, 6, 6, sx, 0, '#140c0a', 3, 0, [0.5, 1])
            }
        }

        // 10. Интерьер и двери
        for (const p of def.props) {
            addRect(car, p.w, p.h, p.x, p.y, p.color, 3, p.z ?? 1, [0.5, 1])
        }

        // 11. Лампы и мягкий полупрозрачный свет за спиной персонажей
        for (const l of def.lamps) {
            addRect(car, 6, 2, l.x, l.y, l.color, 3, 4)
            const { rgb, alpha } = parseColorAlpha(l.glowColor)
            const baseAlpha = alpha < 1 ? alpha : 0.14
            const inner = addRect(car, l.glowSize * 0.55, l.glowSize * 0.45, l.x, l.y - 6, rgb, 3, 0.4, [0.5, 0.5], baseAlpha)
            const outer = addRect(car, l.glowSize, l.glowSize * 0.72, l.x, l.y - 9, rgb, 3, 0.2, [0.5, 0.5], baseAlpha * 0.5)
            if (l.blink) {
                this.blinkSprites.push(inner, outer)
            }
        }

        // 12. Клубы пара (Сцена 4)
        if (def.steamX) {
            def.steamX.forEach((sx, idx) => {
                const puff = addRect(car, 10, 8, sx, -6, '#d9e0e840', 5, 2)
                this.steamPuffs.push({ sprite: puff, baseY: -6, phase: idx * 1.4 })
            })
        }

        // 13. NPC (Проводница / Молодой ГГ)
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

        // 14. Маркер-ромб над ближайшим активным объектом
        this.beacon = addRect(car, 4, 4, 0, 14, '#ffd166', 6, 5, [0.5, 0.5], 0.9)
        this.beacon.rotation = 45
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

        if (sf > 0.001) {
            for (const s of this.scrollers) {
                s.node.x -= s.speed * sf * dt
                if (s.node.x < s.minX) s.node.x = s.maxX
            }
            for (const spoke of this.wheelSpokes) {
                spoke.rotation -= 420 * sf * dt
            }
        }

        if (this.carContainer) {
            if (sf > 0.05) {
                const phase = (this.elapsed * sf) % TRAIN.clackPeriod
                const hit = (phase < 0.08 || (phase > 0.22 && phase < 0.30)) ? TRAIN.clackAmp * sf : 0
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
            p.sprite.y = p.baseY + cycle * 24
            p.sprite.visible = cycle < 0.85
        }

        if (this.beacon && this.beacon.visible) {
            this.beacon.y += Math.sin(this.elapsed * 6) * 0.04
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
        this.wheelSpokes = []
        this.blinkSprites = []
        this.steamPuffs = []
        this.conductorSprite = null
        this.beacon = null
    }
}
