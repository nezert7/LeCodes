import { CAMERA, PLAYER } from './config'
import { Controls } from './controls'
import { heroOldSheet, heroYoungSheet } from './sprites'
import type { RectBounds } from './story/worldData'

export type HeroAge = 'young' | 'old'

export type PlayerEvents = {
    interact: () => void
    ageChanged: (age: HeroAge) => void
}

export const evt = (...parts: Array<string | number>) => {
    console.log('[evt] ' + parts.join(' '))
}

export class Player extends Aspect<'player', Node2D, PlayerEvents> {
    static after = [Controls]
    scene!: Scene2D

    bounds: RectBounds = { minX: -40, maxX: 40, minY: -20, maxY: 10 }
    age: HeroAge = 'young'

    private controls!: Controls
    private youngSprite!: Sprite & { anim: SpriteAnimation }
    private oldSprite!: Sprite & { anim: SpriteAnimation }

    onAttach(): void {
        this.controls = this.scene.get(Controls)!

        this.youngSprite = heroYoungSheet.make('hero', { clip: 'idle', direction: 'S' })
        this.oldSprite = heroOldSheet.make('hero', { clip: 'idle', direction: 'S' })
        this.oldSprite.visible = false

        this.node.add(this.youngSprite, this.oldSprite)
    }

    setAge(age: HeroAge): void {
        if (this.age === age) return
        this.age = age
        this.youngSprite.visible = age === 'young'
        this.oldSprite.visible = age === 'old'
        evt('hero_age', age)
        this.emit('ageChanged', age)
    }

    teleport(x: number, y: number, bounds: RectBounds): void {
        this.bounds = bounds
        this.node.position = [x, y]
        this.controls.clearWalkTarget()
        this.youngSprite.anim.play('idle', 'S')
        this.oldSprite.anim.play('idle', 'S')
    }

    updateFixed(dt: number): void {
        const input = this.controls.consume()

        if (input.interact) {
            this.emit('interact')
        }

        let vx = input.moveX
        let vy = input.moveY

        if (vx === 0 && vy === 0 && input.walkTarget) {
            const dx = input.walkTarget.x - this.node.x
            const dy = input.walkTarget.y - this.node.y
            const dist = Math.hypot(dx, dy)
            if (dist <= PLAYER.tapStopRadius) {
                this.controls.clearWalkTarget()
            } else {
                vx = dx / dist
                vy = dy / dist
            }
        }

        const len = Math.hypot(vx, vy)
        if (len > 0.01) {
            const nx = vx / len
            const ny = vy / len
            const nextX = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, this.node.x + nx * PLAYER.speed * dt))
            const nextY = Math.max(this.bounds.minY, Math.min(this.bounds.maxY, this.node.y + ny * PLAYER.speed * dt))
            this.node.position = [nextX, nextY]
            this.youngSprite.anim.play('walk', [nx, ny])
            this.oldSprite.anim.play('walk', [nx, ny])
        } else {
            this.youngSprite.anim.play('idle')
            this.oldSprite.anim.play('idle')
        }
    }
}

export class PlayerView extends Aspect<'playerView', Node2D> {
    scene!: Scene2D
    private swayTime = 0

    update(dt: number): void {
        this.swayTime += dt
        const cam = this.scene.camera
        const cur = cam.position
        const target = this.node.worldPosition
        const swayY = Math.sin(this.swayTime * CAMERA.swayFreq) * CAMERA.swayAmp
        const t = Math.min(1, CAMERA.followLerp * dt)

        cam.position = [
            cur.x + (target.x - cur.x) * t,
            cur.y + (target.y + swayY - cur.y) * t,
        ]
    }
}
