export type PlayerInput = {
    moveX: number
    interact: boolean
    tapWorldX: number | null
}

export const NO_INPUT: Readonly<PlayerInput> = Object.freeze({
    moveX: 0,
    interact: false,
    tapWorldX: null,
})
