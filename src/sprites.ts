const CHAR_GRID = {
    rect: [0, 0, 64, 64] as [number, number, number, number],
    slice: [4, 4] as [number, number],
    directions: ['S', 'W', 'E', 'N'],
    clips: {
        idle: { frames: [0], perDirection: true },
        walk: { frames: [0, 1, 2, 3], perDirection: true },
    },
}

export const heroYoungSheet = defineSpriteSheet({
    image: asset('../assets/sprites/hero_young_walk.png'),
    anchor: [0.5, 1],
    fps: 8,
    sprites: { hero: CHAR_GRID },
})

export const heroOldSheet = defineSpriteSheet({
    image: asset('../assets/sprites/hero_old_walk.png'),
    anchor: [0.5, 1],
    fps: 6,
    sprites: { hero: CHAR_GRID },
})

export const conductorSheet = defineSpriteSheet({
    image: asset('../assets/sprites/conductor_walk.png'),
    anchor: [0.5, 1],
    fps: 6,
    sprites: { conductor: CHAR_GRID },
})

export async function preloadSprites(): Promise<void> {
    await Promise.all([
        heroYoungSheet.load(),
        heroOldSheet.load(),
        conductorSheet.load(),
    ])
}
