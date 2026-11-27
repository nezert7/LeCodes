import { COLORS } from './config'
import { Controls } from './controls'
import { GameMode } from './game'
import { Hud } from './hud'
import { evt } from './player'
import { preloadSprites } from './sprites'

export async function boot(): Promise<void> {
    await preloadSprites()

    const scene = new Scene2D({
        background: COLORS.bg,
        filter: 'nearest',
        ySort: true,
    })

    const s = scene
        .system(Controls)
        .system(Hud)
        .system(GameMode)

    s.game.setup()

    const wakeBtn = UIButton(
        UIText('Проснуться').style({ color: '#1b140d', fontSize: 18 }),
    )
        .style({
            backgroundColor: COLORS.accent,
            borderRadius: 14,
            paddingVertical: 14,
            paddingHorizontal: 36,
            marginTop: 32,
            alignItems: 'center',
            justifyContent: 'center',
            $pressed: { backgroundColor: COLORS.accentPressed },
        })
        .named('wake-up')
        .onClick(() => {
            evt('wake_up')
            s.game.start()
        })

    const intro = UIScreen(
        UIColumn(
            UIText('CLACK-CLACK').style({ color: COLORS.textMuted, fontSize: 14 }),
            UIText('…где…?').style({ color: COLORS.text, fontSize: 34, marginTop: 12 }),
            wakeBtn,
        ).style({ alignItems: 'center', justifyContent: 'center', padding: 32 }),
    )
        .style({ backgroundColor: '#050407', alignItems: 'center', justifyContent: 'center' })
        .named('intro')

    intro.open()
    evt('boot_ready')
}

export function run(): void {
    boot().catch((e) => console.warn('boot failed', e))
}
