import { NO_INPUT, type PlayerInput } from './input'

export type SidePadButtons = {
    left: UIButton
    right: UIButton
}

export class Controls extends System<'controls', Scene2D> {
    input: PlayerInput = NO_INPUT
    blocked = false

    private pad: SidePadButtons | null = null
    private pendingInteract = false
    private pendingTapX: number | null = null

    private onKey = (e: InputKeyEvent): void => {
        if (e.repeat || this.blocked) return
        if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
            this.pendingInteract = true
        }
    }

    private onSceneClick = (ev: ClickEvent): void => {
        if (this.blocked) return
        this.pendingTapX = ev.worldX
    }

    onAttach(): void {
        Input.on('keydown', this.onKey)
        this.scene.addEventListener('click', this.onSceneClick)
    }

    onDetach(): void {
        Input.off('keydown', this.onKey)
        this.scene.removeEventListener('click', this.onSceneClick)
    }

    bindPad(pad: SidePadButtons): void {
        this.pad = pad
    }

    requestInteract(): void {
        if (!this.blocked) this.pendingInteract = true
    }

    clearPending(): void {
        this.pendingInteract = false
        this.pendingTapX = null
    }

    updateBefore(): void {
        if (this.blocked) {
            this.input = NO_INPUT
            this.pendingInteract = false
            this.pendingTapX = null
            return
        }

        const left = Input.key('ArrowLeft') || Input.key('KeyA') || Boolean(this.pad?.left.isPressed)
        const right = Input.key('ArrowRight') || Input.key('KeyD') || Boolean(this.pad?.right.isPressed)
        const moveX = (right ? 1 : 0) - (left ? 1 : 0)

        if (moveX !== 0) {
            this.pendingTapX = null
        }

        this.input = {
            moveX,
            interact: this.pendingInteract,
            tapWorldX: this.pendingTapX,
        }
    }

    consume(): PlayerInput {
        const out: PlayerInput = {
            moveX: this.input.moveX,
            interact: this.pendingInteract,
            tapWorldX: this.pendingTapX,
        }
        this.pendingInteract = false
        this.pendingTapX = null
        return out
    }
}
