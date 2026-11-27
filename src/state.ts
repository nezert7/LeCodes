export type CarId = 'coupe' | 'corridor' | 'dining'
export type HeroAge = 'young' | 'old'

export type DialogueChoice = {
    id: string
    label: string
    nextNode?: string
    effect?: string
}

export type DialogueNode = {
    id: string
    speaker: string
    text: string
    choices?: DialogueChoice[]
    nextNode?: string
    effect?: string
}

export type TicketMemory = {
    stage: string
    stamp: string
}

export type GameState = {
    carId: CarId
    heroAge: HeroAge
    flags: Record<string, boolean>
    mirrorWipes: number
    memories: TicketMemory[]
    activeDialogue: DialogueNode | null
    ticketOpen: boolean
}

export function createInitialState(): GameState {
    return {
        carId: 'coupe',
        heroAge: 'young',
        flags: {},
        mirrorWipes: 0,
        memories: [],
        activeDialogue: null,
        ticketOpen: false,
    }
}

export function addMemory(state: GameState, stage: string, stamp: string): void {
    if (state.memories.some(m => m.stage === stage)) return
    state.memories.push({ stage, stamp })
}
