export type PlayerInput = {
    moveX: number
    moveY: number
    interact: boolean
    walkTarget: { x: number; y: number } | null
}

export const NO_INPUT: Readonly<PlayerInput> = Object.freeze({
    moveX: 0,
    moveY: 0,
    interact: false,
    walkTarget: null,
})
