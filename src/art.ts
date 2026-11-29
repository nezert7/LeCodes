export type MoodId = 'sunset' | 'dusk' | 'night' | 'white'

export type MoodTextures = {
  layers: Texture2D[] // 0_sky .. 8_viaduct (640x180)
}

export type CarArtTextures = {
  shell: Texture2D
  furniture: Texture2D
  tea: Texture2D
  newspaper: Texture2D
  ticket: Texture2D
  dining: Texture2D
  tail: Texture2D
  corridor: Texture2D
  platzkart: Texture2D
  factory: Texture2D
  vestibule: Texture2D
  cab: Texture2D
  cabDim: Texture2D
}

export const wheelsSheet = defineSpriteSheet({
  image: asset('../assets/art/train_wide/layers/6_wheels_4frames.png'),
  anchor: [0.5, 0.5],
  fps: 10,
  sprites: {
    wheels: {
      rect: [0, 0, 704, 83],
      slice: [4, 1],
      clips: { roll: [0, 1, 2, 3] },
    },
  },
})

export const cabFireSheet = defineSpriteSheet({
  image: asset('../assets/art/train_wide/layers/cab_fire_4frames.png'),
  anchor: [0.5, 0.5],
  fps: 8,
  sprites: {
    fire: {
      rect: [0, 0, 704, 83],
      slice: [4, 1],
      clips: { burn: [0, 1, 2, 3] },
    },
  },
})

export const cabWheelsSheet = defineSpriteSheet({
  image: asset('../assets/art/train_wide/layers/cab_wheels_4frames.png'),
  anchor: [0.5, 0.5],
  fps: 10,
  sprites: {
    wheels: {
      rect: [0, 0, 704, 83],
      slice: [4, 1],
      clips: { roll: [0, 1, 2, 3] },
    },
  },
})

export const cabSmokeSheet = defineSpriteSheet({
  image: asset('../assets/art/train_wide/layers/cab_smoke_4frames.png'),
  anchor: [0.5, 0.5],
  fps: 6,
  sprites: {
    smoke: {
      rect: [0, 0, 704, 48],
      slice: [4, 1],
      clips: { puff: [0, 1, 2, 3] },
    },
  },
})

export const mirrorFogSheet = defineSpriteSheet({
  image: asset('../assets/art/train_wide/layers/5_mirror_fog_4frames.png'),
  anchor: [0.5, 0.5],
  fps: 3,
  sprites: {
    fog: {
      rect: [0, 0, 704, 83],
      slice: [4, 1],
      clips: { shimmer: [0, 1, 2, 3], clear: [3] },
    },
  },
})

export const exclSheet = defineSpriteSheet({
  image: asset('../assets/art/train_wide/layers/ui_excl_2frames.png'),
  anchor: [0.5, 0.5],
  fps: 3,
  sprites: {
    excl: {
      rect: [0, 0, 24, 16],
      slice: [2, 1],
      clips: { pulse: [0, 1] },
    },
  },
})

const MOOD_PATHS: Record<MoodId, string[]> = {
  sunset: [
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/0_sky.png'),
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/1_clouds.png'),
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/2_mountains_far.png'),
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/3_mountains_mid.png'),
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/4_fog_back.png'),
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/5_mountains_near.png'),
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/6_fog_front.png'),
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/7_forest.png'),
    asset('../assets/art/train_wide/background_320x180/1_sunset_restaurant/8_viaduct.png'),
  ],
  dusk: [
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/0_sky.png'),
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/1_clouds.png'),
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/2_mountains_far.png'),
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/3_mountains_mid.png'),
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/4_fog_back.png'),
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/5_mountains_near.png'),
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/6_fog_front.png'),
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/7_forest.png'),
    asset('../assets/art/train_wide/background_320x180/2_dusk_platzkart/8_viaduct.png'),
  ],
  night: [
    asset('../assets/art/train_wide/background_320x180/3_night_technical/0_sky.png'),
    asset('../assets/art/train_wide/background_320x180/3_night_technical/1_clouds.png'),
    asset('../assets/art/train_wide/background_320x180/3_night_technical/2_mountains_far.png'),
    asset('../assets/art/train_wide/background_320x180/3_night_technical/3_mountains_mid.png'),
    asset('../assets/art/train_wide/background_320x180/3_night_technical/4_fog_back.png'),
    asset('../assets/art/train_wide/background_320x180/3_night_technical/5_mountains_near.png'),
    asset('../assets/art/train_wide/background_320x180/3_night_technical/6_fog_front.png'),
    asset('../assets/art/train_wide/background_320x180/3_night_technical/7_forest.png'),
    asset('../assets/art/train_wide/background_320x180/3_night_technical/8_viaduct.png'),
  ],
  white: [
    asset('../assets/art/train_wide/background_320x180/4_white_finale/0_sky.png'),
    asset('../assets/art/train_wide/background_320x180/4_white_finale/1_clouds.png'),
    asset('../assets/art/train_wide/background_320x180/4_white_finale/2_mountains_far.png'),
    asset('../assets/art/train_wide/background_320x180/4_white_finale/3_mountains_mid.png'),
    asset('../assets/art/train_wide/background_320x180/4_white_finale/4_fog_back.png'),
    asset('../assets/art/train_wide/background_320x180/4_white_finale/5_mountains_near.png'),
    asset('../assets/art/train_wide/background_320x180/4_white_finale/6_fog_front.png'),
    asset('../assets/art/train_wide/background_320x180/4_white_finale/7_forest.png'),
    asset('../assets/art/train_wide/background_320x180/4_white_finale/8_viaduct.png'),
  ],
}

export const ART = {
  moods: {} as Record<MoodId, MoodTextures>,
  car: null as unknown as CarArtTextures,
}

export async function preloadArt(): Promise<void> {
  const [
    shell,
    furniture,
    tea,
    newspaper,
    ticket,
    dining,
    tail,
    corridor,
    platzkart,
    factory,
    vestibule,
    cab,
    cabDim,
  ] = await Promise.all([
    Texture2D.load(asset('../assets/art/train_wide/layers/0_car_shell.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/1_furniture.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/2_item_tea.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/3_item_newspaper.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/4_item_ticket.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/dining_car.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/tail_car.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/corridor_car.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/platzkart_car.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/factory_car.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/vestibule_car.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/cab_loco.png')),
    Texture2D.load(asset('../assets/art/train_wide/layers/cab_loco_dim.png')),
    wheelsSheet.load(),
    mirrorFogSheet.load(),
    cabFireSheet.load(),
    cabWheelsSheet.load(),
    cabSmokeSheet.load(),
    exclSheet.load(),
  ])

  ART.car = {
    shell,
    furniture,
    tea,
    newspaper,
    ticket,
    dining,
    tail,
    corridor,
    platzkart,
    factory,
    vestibule,
    cab,
    cabDim,
  }

  const moodKeys: MoodId[] = ['sunset', 'dusk', 'night', 'white']
  await Promise.all(
    moodKeys.map(async (m) => {
      const layers = await Promise.all(MOOD_PATHS[m].map((p) => Texture2D.load(p)))
      ART.moods[m] = { layers }
    }),
  )
}