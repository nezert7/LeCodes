import { preloadArt } from './art'
import { UI } from './config'
import { Controls } from './controls'
import { GameMode } from './game'
import { Hud } from './hud'
import { evt } from './player'
import { preloadSprites } from './sprites'
import { TrainWorld } from './trainWorld'

export async function boot(): Promise<void> {
    await Promise.all([preloadSprites(), preloadArt()])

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
        UIText('Проснуться').style({ color: '#17120c', fontSize: 18 }),
    )
        .style({
            backgroundColor: UI.accent,
            borderRadius: 14,
            paddingVertical: 14,
            paddingHorizontal: 38,
            marginTop: 34,
            alignItems: 'center',
            justifyContent: 'center',
            $pressed: { backgroundColor: UI.accentPressed },
        })
        .named('wake-up')
        .onClick(() => {
            evt('wake_up')
            s.game.start()
        })

    const intro = UIScreen(
        UIColumn(
            UIText('CLACK-CLACK').style({ color: UI.muted, fontSize: 13 }),
            UIText('…где…?').style({ color: UI.text, fontSize: 36, marginTop: 14 }),
            wakeBtn,
        ).style({ alignItems: 'center', justifyContent: 'center', padding: 32 }),
    )
        .style({ backgroundColor: '#05070d', alignItems: 'center', justifyContent: 'center' })
        .named('intro')

    intro.open()
    evt('boot_ready')
}

export function run(): void {
    boot().catch((e) => console.warn('boot failed', e))
}
