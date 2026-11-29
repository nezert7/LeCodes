import { preloadArt } from './art'
import { UI } from './config'
import { Controls } from './controls'
import { GameMode } from './game'
import { Hud } from './hud'
import { evt } from './player'
import { preloadSprites } from './sprites'
import { TrainWorld } from './trainWorld'

export async function boot(): Promise<void> {
  await Promise.all([
    preloadSprites(),
    preloadArt(),
    registerFont(UI.font, asset('../assets/fonts/GameFont.ttf')),
  ])

  const scene = new Scene2D({
    background: '#09111f',
    filter: 'nearest',
    ySort: false,
  })

  const s = scene
    .system(Controls)
    .system(TrainWorld)
    .system(Hud)
    .system(GameMode)

  s.game.setup()

  const wakeBtn = UIButton(
    UIText('ПРОСНУТЬСЯ').style({
      fontFamily: UI.font,
      color: '#1c1208',
      fontSize: 18,
    }),
  )
    .style({
      backgroundColor: UI.brass,
      borderRadius: 0,
      borderTopWidth: 3,
      borderLeftWidth: 3,
      borderBottomWidth: 3,
      borderRightWidth: 3,
      borderTopColor: UI.brassLight,
      borderLeftColor: UI.brassLight,
      borderBottomColor: UI.brassDark,
      borderRightColor: UI.brassDark,
      paddingVertical: 12,
      paddingHorizontal: 32,
      marginTop: 28,
      alignItems: 'center',
      justifyContent: 'center',
      $pressed: {
        backgroundColor: UI.brassPressed,
        borderTopColor: UI.brassDark,
        borderLeftColor: UI.brassDark,
        borderBottomColor: UI.brassLight,
        borderRightColor: UI.brassLight,
      },
    })
    .named('wake-up')
    .onClick(() => {
      evt('wake_up')
      s.game.start()
    })

  const intro = UIScreen(
    UIColumn(
      UIText('CLACK-CLACK').style({
        fontFamily: UI.font,
        color: UI.brass,
        fontSize: 15,
      }),
      UIText('…где…?').style({
        fontFamily: UI.font,
        color: UI.text,
        fontSize: 38,
        marginTop: 12,
      }),
      wakeBtn,
    ).style({
      backgroundColor: UI.card,
      borderRadius: 0,
      borderTopWidth: 3,
      borderLeftWidth: 3,
      borderBottomWidth: 3,
      borderRightWidth: 3,
      borderTopColor: UI.brass,
      borderLeftColor: UI.brass,
      borderBottomColor: UI.borderDark,
      borderRightColor: UI.borderDark,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 30,
      paddingHorizontal: 44,
    }),
  )
    .style({
      backgroundColor: '#070910',
      alignItems: 'center',
      justifyContent: 'center',
    })
    .named('intro')

  intro.open()
  evt('boot_ready')
}

export function run(): void {
  boot().catch((e) => console.warn('boot failed', e))
}