import { TRAIN } from './config'
import { conductorSheet } from './sprites'
import { CARS, type CarDef, type HotspotDef, type Rect } from './story/cars'
import type { CarId } from './state'

type ScrollItem = {
    sprite: Sprite
    minX: number
    maxX: number
    speedMul: number
}

export class World extends System<'world', Scene2D> {
    currentCar!: CarDef
    private carRoot: Node2D | null = null
    private ownedNodes: Node2D[] = []
    private scrollItems: ScrollItem[] = []
    private npcs = new Map<string, Sprite & { anim: SpriteAnimation }>()
    private beacon: Sprite | null = null
    private elapsed = 0

    loadCar(carId: CarId): { bounds: Rect, colliders: Rect[], hotspots: HotspotDef[], spawn: [number, number] } {
        this.clearCurrentCar()

        const car = CARS[carId]
        this.currentCar = car
        this.scene.background = car.bgColor

        const root = new Node2D()
        this.carRoot = root
        const colliders: Rect[] = []

        const addPart = <T extends Node2D>(node: T): T => {
            root.add(node)
            this.ownedNodes.push(node)
            return node
        }

        // 1. Внешняя оболочка вагона (корпус + тёмная окантовка)
        addPart(new Sprite({
            size: [car.width + 8, car.height + 16],
            color: car.wallTrim,
            position: [0, 3],
            renderPriority: 1,
            z: -10,
        }))

        // 2. Пол вагона + ковровая дорожка
        addPart(new Sprite({
            size: [car.width, car.height],
            color: car.floorColor,
            position: [0, 0],
            renderPriority: 2,
            z: -6,
        }))

        addPart(new Sprite({
            size: [car.width - 12, Math.min(18, car.height * 0.42)],
            color: car.carpetColor,
            position: [0, -2],
            renderPriority: 2,
            z: -5,
        }))

        // 3. Задняя стена вагона
        const topWallY = car.height / 2 + 2
        addPart(new Sprite({
            size: [car.width, 16],
            color: car.wallColor,
            position: [0, topWallY],
            renderPriority: 2,
            z: -4,
        }))

        // 4. Окна с живым закатом и пролетающими силуэтами деревьев/столбов
        for (const wx of car.windowsX) {
            addPart(new Sprite({
                size: [26, 12],
                color: '#21130e',
                position: [wx, topWallY + 1],
                renderPriority: 2,
                z: -3,
            }))
            addPart(new Sprite({
                size: [22, 9],
                color: car.skyTop,
                position: [wx, topWallY + 2],
                renderPriority: 2,
                z: -2,
            }))
            addPart(new Sprite({
                size: [22, 4],
                color: car.skyBottom,
                position: [wx, topWallY - 0.5],
                renderPriority: 2,
                z: -1.5,
            }))

            // Силуэт дерева / телеграфного столба, бегущий внутри окна
            const pole = addPart(new Sprite({
                size: [2, 8],
                color: '#2b1612',
                position: [wx + 6, topWallY + 1],
                renderPriority: 2,
                z: -1,
            }))
            this.scrollItems.push({ sprite: pole, minX: wx - 9, maxX: wx + 9, speedMul: 1 })

            // Тёплая полоса закатного света на полу вагона
            addPart(new Sprite({
                size: [22, 16],
                color: '#f5b04128',
                position: [wx, topWallY - 14],
                renderPriority: 2,
                z: -4.5,
            }))
        }

        // 5. Мебель и сюжетные предметы (ySort по ногам)
        for (const p of car.props) {
            addPart(new Sprite({
                size: [p.w, p.h],
                color: p.color,
                position: [p.x, p.y - p.h / 2],
                anchor: [0.5, 1],
                renderPriority: 4,
                z: p.z ?? 0,
            }))
            if (p.accentColor) {
                addPart(new Sprite({
                    size: [Math.max(2, p.w - 3), p.accentH ?? Math.max(2, p.h * 0.4)],
                    color: p.accentColor,
                    position: [p.x, p.y - p.h / 2 + (p.accentOffsetY ?? 0)],
                    anchor: [0.5, 1],
                    renderPriority: 4,
                    z: (p.z ?? 0) + 0.1,
                }))
            }
            if (p.solid) {
                colliders.push({ x: p.x, y: p.y - 2, w: p.w, h: p.h * 0.7 })
            }
        }

        // 6. NPC (Проводница и т.д.)
        for (const npc of car.npcs) {
            const sprite = conductorSheet.make('conductor', {
                position: [npc.x, npc.y],
                z: 0,
                clip: 'idle',
                direction: npc.direction,
            })
            addPart(sprite)
            this.npcs.set(npc.id, sprite)
            if (npc.solid) {
                colliders.push({ x: npc.x, y: npc.y, w: 12, h: 10 })
            }
        }

        // 7. Плавающий золотой маячок над ближайшей точкой интереса
        this.beacon = addPart(new Sprite({
            size: [5, 5],
            color: '#ffd166',
            position: [0, 0],
            renderPriority: 6,
            z: 10,
        }))
        this.beacon.visible = false

        this.scene.add(root)

        return {
            bounds: { x: 0, y: 0, w: car.width, h: car.height },
            colliders,
            hotspots: car.hotspots,
            spawn: car.spawn,
        }
    }

    moveConductorAside(): Rect[] {
        const npc = this.npcs.get('conductor')
        if (npc) {
            npc.y = 11
            npc.anim.play('idle', 'S')
        }
        // Пересчитываем коллайдеры без проводницы на проходе
        const colliders: Rect[] = []
        for (const p of this.currentCar.props) {
            if (p.solid) colliders.push({ x: p.x, y: p.y - 2, w: p.w, h: p.h * 0.7 })
        }
        return colliders
    }

    highlightHotspot(hotspot: HotspotDef | null): void {
        if (!this.beacon) return
        if (!hotspot) {
            this.beacon.visible = false
            return
        }
        this.beacon.visible = true
        this.beacon.x = hotspot.x
        this.beacon.y = hotspot.y + 16
    }

    update(dt: number): void {
        this.elapsed += dt

        // Пролетающие за окнами столбы (слева направо или справа налево — поезд едет вправо)
        for (const item of this.scrollItems) {
            item.sprite.x -= TRAIN.skyScrollSpeed * item.speedMul * dt
            if (item.sprite.x < item.minX) {
                item.sprite.x = item.maxX
            }
        }

        // Парный ритм «clack-clack» — лёгкое покачивание вагона на стыках рельсов
        if (this.carRoot) {
            const phase = this.elapsed % TRAIN.clackPeriod
            const bump = (phase < 0.08 || (phase > 0.22 && phase < 0.30)) ? TRAIN.clackAmp : 0
            this.carRoot.y = bump
        }

        // Мягкое пульсирование маячка над интерактивным объектом
        if (this.beacon && this.beacon.visible) {
            this.beacon.y += Math.sin(this.elapsed * 6) * 0.06
        }
    }

    private clearCurrentCar(): void {
        if (this.carRoot) {
            this.scene.remove(this.carRoot)
            for (const n of this.ownedNodes) n.destroy()
            this.carRoot.destroy()
        }
        this.carRoot = null
        this.ownedNodes = []
        this.scrollItems = []
        this.npcs.clear()
        this.beacon = null
    }
}
