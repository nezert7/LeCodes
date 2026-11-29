import { CAMERA, PLAYER } from './config'
import { Controls } from './controls'
import { heroOldSheet, heroYoungSheet } from './sprites'

export type HeroAge = 'young' | 'old'

export type PlayerEvents = {
    interact: () => void
    tapSpot: (worldX: number) => void
    arrivedAtAuto: (hotspotId: string) => void
}

export const evt = (...parts: Array<string | number>) => {
    console.log('[evt] ' + parts.join(' '))
}

export class Player extends Aspect<'player', Node2D, PlayerEvents> {
    static after = [Controls]
    scene!: Scene2D

    minX = -64
    maxX = 62
    age: HeroAge = 'young'

    private controls!: Controls
    private youngSprite!: Sprite & { anim: SpriteAnimation }
    private oldSprite!: Sprite & { anim: SpriteAnimation }
    private targetX: number | null = null
    private autoHotspotId: string | null = null
    private glitchTimer = 0

    onAttach(): void {
        this.controls = this.scene.get(Controls)!

        this.youngSprite = heroYoungSheet.make('hero', { clip: 'idle', direction: 'E' })
        this.youngSprite.renderPriority = 4
        this.youngSprite.z = 5

        this.oldSprite = heroOldSheet.make('hero', { clip: 'idle', direction: 'E' })
        this.oldSprite.renderPriority = 4
        this.oldSprite.z = 5
        this.oldSprite.visible = false

        this.node.add(this.youngSprite, this.oldSprite)
    }

    setAge(age: HeroAge): void {
        this.age = age
        this.glitchTimer = 0
        this.applySpriteVisibility()
        evt('hero_age', age)
    }

    triggerOldGlitch(seconds = 0.45): void {
        if (this.age === 'old') return
        this.glitchTimer = seconds
        this.youngSprite.visible = false
        this.oldSprite.visible = true
    }

    setBounds(minX: number, maxX: number): void {
        this.minX = minX
        this.maxX = maxX
    }

    place(x: number, minX: number, maxX: number, facing: 'E' | 'W' = 'E'): void {
        this.minX = minX
        this.maxX = maxX
        this.targetX = null
        this.autoHotspotId = null
        this.node.position = [x, PLAYER.floorY]
        this.youngSprite.anim.play('idle', facing)
        this.oldSprite.anim.play('idle', facing)
    }

    walkTo(x: number, autoHotspotId: string | null = null): void {
        this.targetX = Math.max(this.minX, Math.min(this.maxX, x))
        this.autoHotspotId = autoHotspotId
    }

    stopWalk(): void {
        this.targetX = null
        this.autoHotspotId = null
        this.youngSprite.anim.play('idle')
        this.oldSprite.anim.play('idle')
    }

    updateFixed(dt: number): void {
        if (this.glitchTimer > 0) {
            this.glitchTimer -= dt
            if (this.glitchTimer <= 0) this.applySpriteVisibility()
        }

        const input = this.controls.consume()
        if (input.interact) {
            this.stopWalk()
            this.emit('interact')
            return
        }

        if (input.tapWorldX !== null) {
            this.emit('tapSpot', input.tapWorldX)
        }

        let vx = input.moveX
        if (vx !== 0) {
            this.targetX = null
            this.autoHotspotId = null
        } else if (this.targetX !== null) {
            const dx = this.targetX - this.node.x
            const stopDist = this.autoHotspotId ? PLAYER.interactRadius * 0.68 : PLAYER.tapStopRadius
            if (Math.abs(dx) <= stopDist) {
                const auto = this.autoHotspotId
                this.targetX = null
                this.autoHotspotId = null
                this.youngSprite.anim.play('idle')
                this.oldSprite.anim.play('idle')
                if (auto) this.emit('arrivedAtAuto', auto)
                return
            }
            vx = dx > 0 ? 1 : -1
        }

        if (vx !== 0) {
            const nextX = Math.max(this.minX, Math.min(this.maxX, this.node.x + vx * PLAYER.speed * dt))
            this.node.position = [nextX, PLAYER.floorY]
            this.youngSprite.anim.play('walk', [vx, 0])
            this.oldSprite.anim.play('walk', [vx, 0])
        } else {
            this.youngSprite.anim.play('idle')
            this.oldSprite.anim.play('idle')
        }
    }

    private applySpriteVisibility(): void {
        this.youngSprite.visible = this.age === 'young'
        this.oldSprite.visible = this.age === 'old'
    }
}

export class PlayerView extends Aspect<'playerView', Node2D> {
    scene!: Scene2D

    shakeIntensity = 0
    private focusPoint: { x: number; y: number; zoom: number } | null = null
    private time = 0

    setFirstPersonFocus(x: number, y: number, zoom: number = CAMERA.zoomFirstPerson): void {
        this.focusPoint = { x, y, zoom }
    }

    clearFocus(): void {
        this.focusPoint = null
    }

    snapToPlayer(): void {
        this.scene.camera.zoom = CAMERA.zoomThirdPerson
        this.scene.camera.position = [this.node.x, CAMERA.offsetY]
    }

    update(dt: number): void {
        this.time += dt
        const cam = this.scene.camera
        const cur = cam.position

        const targetX = this.focusPoint ? this.focusPoint.x : this.node.x
        const targetY = this.focusPoint ? this.focusPoint.y : CAMERA.offsetY
        const targetZoom = this.focusPoint ? this.focusPoint.zoom : CAMERA.zoomThirdPerson

        const posT = Math.min(1, CAMERA.followLerp * dt)
        const zoomT = Math.min(1, CAMERA.zoomLerp * dt)

        const sx = this.shakeIntensity > 0 ? Math.sin(this.time * 47) * this.shakeIntensity : 0
        const sy = this.shakeIntensity > 0 ? Math.cos(this.time * 53) * this.shakeIntensity : 0

        cam.zoom = cam.zoom + (targetZoom - cam.zoom) * zoomT
        cam.position = [
            cur.x + (targetX - cur.x) * posT + sx,
            cur.y + (targetY - cur.y) * posT + sy,
        ]
    }
}
