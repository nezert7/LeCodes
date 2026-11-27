import { NO_INPUT, type PlayerInput } from './input'

export type PadButtons = {
    up: UIButton
    down: UIButton
    left: UIButton
    right: UIButton
}

export class Controls extends System<'controls', Scene2D> {
    input: PlayerInput = NO_INPUT
    blocked = false

    private pad: PadButtons | null = null
    private pendingInteract = false
    private walkTarget: { x: number; y: number } | null = null

    private onKey = (e: InputKeyEvent): void => {
        if (e.repeat || this.blocked) return
        if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
            this.pendingInteract = true
        }
    }

    private onSceneClick = (ev: ClickEvent): void => {
        if (this.blocked) return
        this.walkTarget = { x: ev.worldX, y: ev.worldY }
    }

    onAttach(): void {
        Input.on('keydown', this.onKey)
        this.scene.addEventListener('click', this.onSceneClick)
    }

    onDetach(): void {
        Input.off('keydown', this.onKey)
        this.scene.removeEventListener('click', this.onSceneClick)
    }

    bindPad(buttons: PadButtons): void {
        this.pad = buttons
    }

    requestInteract(): void {
        if (!this.blocked) this.pendingInteract = true
    }

    clearWalkTarget(): void {
        this.walkTarget = null
    }

    updateBefore(): void {
        if (this.blocked) {
            this.input = NO_INPUT
            this.walkTarget = null
            this.pendingInteract = false
            return
        }

        const p = this.pad
        const left = Input.key('ArrowLeft') || Input.key('KeyA') || Boolean(p?.left.isPressed)
        const right = Input.key('ArrowRight') || Input.key('KeyD') || Boolean(p?.right.isPressed)
        const up = Input.key('ArrowUp') || Input.key('KeyW') || Boolean(p?.up.isPressed)
        const down = Input.key('ArrowDown') || Input.key('KeyS') || Boolean(p?.down.isPressed)

        const moveX = (right ? 1 : 0) - (left ? 1 : 0)
        const moveY = (up ? 1 : 0) - (down ? 1 : 0)

        if (moveX !== 0 || moveY !== 0) {
            this.walkTarget = null
        }

        this.input = {
            moveX,
            moveY,
            interact: this.pendingInteract,
            walkTarget: this.walkTarget,
        }
    }

    consume(): PlayerInput {
        const out: PlayerInput = {
            moveX: this.input.moveX,
            moveY: this.input.moveY,
            interact: this.pendingInteract,
            walkTarget: this.walkTarget,
        }
        this.pendingInteract = false
        return out
    }
}
