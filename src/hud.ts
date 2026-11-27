import { COLORS } from './config'
import type { PadButtons } from './controls'

export type DialogChoice = {
    id: string
    label: string
    onPick: () => void
}

export type DialogState = {
    speaker: string
    text: string
    choices?: DialogChoice[]
    onClose?: () => void
}

export type TicketData = {
    unlocked: boolean
    route: string
    notes: string[]
}

export class Hud extends System<'hud', Scene2D> {
    private carTitle = signal('')
    private carSubtitle = signal('')
    private nearbyLabel = signal('')
    private hasTicket = signal(false)

    private onInteractCb: (() => void) | null = null
    private onOpenTicketCb: (() => void) | null = null

    private baseWidgets: UIWidget[] = []
    private padButtons!: PadButtons

    onAttach(): void {
        const header = UIWidget(
            UIColumn(
                UIText(() => this.carTitle.value).style({ color: COLORS.text, fontSize: 16 }),
                UIText(() => this.carSubtitle.value).style({ color: COLORS.textMuted, fontSize: 12 }),
            ).style({
                backgroundColor: COLORS.panel,
                borderRadius: 12,
                paddingVertical: 8,
                paddingHorizontal: 14,
            }),
        ).style({ top: 'safe-top', left: 16 })

        const ticketBtn = UIButton(
            UIText(() => (this.hasTicket.value ? 'Билет' : '???')).style({ color: COLORS.text, fontSize: 14 }),
        )
            .style({
                backgroundColor: COLORS.panel,
                borderRadius: 12,
                paddingVertical: 10,
                paddingHorizontal: 14,
                $pressed: { backgroundColor: COLORS.padPressed },
            })
            .named('open-ticket')
            .onClick(() => this.onOpenTicketCb?.())

        const topRight = UIWidget(ticketBtn).style({ top: 'safe-top', right: 16 })

        const makePadBtn = (label: string, name: string) =>
            UIButton(UIText(label).style({ color: COLORS.text, fontSize: 18 }))
                .style({
                    width: 46,
                    height: 46,
                    backgroundColor: COLORS.pad,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    $pressed: { backgroundColor: COLORS.padPressed },
                })
                .named(name)

        const up = makePadBtn('▲', 'pad-up')
        const down = makePadBtn('▼', 'pad-down')
        const left = makePadBtn('◄', 'pad-left')
        const right = makePadBtn('►', 'pad-right')
        this.padButtons = { up, down, left, right }

        const dpadWidget = UIWidget(
            UIColumn(
                up,
                UIRow(left, down, right).style({ gap: 6 }),
            ).style({ alignItems: 'center', gap: 6 }),
        ).style({ bottom: 28, left: 18 })

        const actionBtn = UIButton(
            UIText(() => (this.nearbyLabel.value ? `? ${this.nearbyLabel.value}` : 'Осмотреться')).style({
                color: '#1b140d',
                fontSize: 15,
            }),
        )
            .style({
                backgroundColor: COLORS.accent,
                borderRadius: 14,
                paddingVertical: 14,
                paddingHorizontal: 18,
                $pressed: { backgroundColor: COLORS.accentPressed },
            })
            .named('interact')
            .onClick(() => this.onInteractCb?.())

        const actionWidget = UIWidget(actionBtn).style({ bottom: 38, right: 18 })

        this.baseWidgets = [header, topRight, dpadWidget, actionWidget]
        this.scene.widgets(...this.baseWidgets)
    }

    getPadButtons(): PadButtons {
        return this.padButtons
    }

    bindCallbacks(onInteract: () => void, onOpenTicket: () => void): void {
        this.onInteractCb = onInteract
        this.onOpenTicketCb = onOpenTicket
    }

    setCarHeader(title: string, subtitle: string): void {
        this.carTitle.value = title
        this.carSubtitle.value = subtitle
    }

    setNearby(label: string): void {
        this.nearbyLabel.value = label
    }

    setTicketUnlocked(unlocked: boolean): void {
        this.hasTicket.value = unlocked
    }

    showDialog(dialog: DialogState): void {
        const choiceNodes = (dialog.choices ?? []).map((ch) =>
            UIButton(UIText(ch.label).style({ color: COLORS.text, fontSize: 15 }))
                .style({
                    backgroundColor: '#2c2438',
                    borderRadius: 10,
                    paddingVertical: 11,
                    paddingHorizontal: 14,
                    alignItems: 'center',
                    $pressed: { backgroundColor: COLORS.padPressed },
                })
                .named(`choice-${ch.id}`)
                .onClick(() => ch.onPick()),
        )

        const footerNodes =
            choiceNodes.length > 0
                ? choiceNodes
                : [
                    UIButton(UIText('Дальше').style({ color: '#1b140d', fontSize: 15 }))
                        .style({
                            backgroundColor: COLORS.accent,
                            borderRadius: 10,
                            paddingVertical: 11,
                            paddingHorizontal: 18,
                            alignItems: 'center',
                            $pressed: { backgroundColor: COLORS.accentPressed },
                        })
                        .named('dialog-next')
                        .onClick(() => {
                            this.hideOverlay()
                            dialog.onClose?.()
                        }),
                ]

        const overlay = UIWidget(
            UIColumn(
                UIText(dialog.speaker).style({ color: COLORS.accent, fontSize: 14 }),
                UIText(dialog.text).style({ color: COLORS.text, fontSize: 16 }),
                UIColumn(...footerNodes).style({ gap: 8, marginTop: 8 }),
            ).style({
                backgroundColor: COLORS.panel,
                borderRadius: 16,
                padding: 18,
                gap: 8,
            }),
        ).style({ left: 16, right: 16, bottom: 24 })

        this.scene.widgets(...this.baseWidgets, overlay)
    }

    showTicket(ticket: TicketData, onClose: () => void): void {
        const lines =
            ticket.notes.length > 0
                ? ticket.notes.map((n) => UIText(`• ${n}`).style({ color: COLORS.text, fontSize: 14 }))
                : [UIText('Чернила стерлись. Ни даты, ни станции.').style({ color: COLORS.textMuted, fontSize: 14 })]

        const overlay = UIWidget(
            UIColumn(
                UIText('БИЛЕТ · CLACK-CLACK').style({ color: COLORS.accent, fontSize: 16 }),
                UIText(ticket.route).style({ color: COLORS.textMuted, fontSize: 13 }),
                UIColumn(...lines).style({ gap: 6, marginTop: 8 }),
                UIButton(UIText('Убрать в карман').style({ color: '#1b140d', fontSize: 15 }))
                    .style({
                        backgroundColor: COLORS.accent,
                        borderRadius: 10,
                        paddingVertical: 11,
                        paddingHorizontal: 16,
                        marginTop: 12,
                        alignItems: 'center',
                    })
                    .named('close-ticket')
                    .onClick(() => {
                        this.hideOverlay()
                        onClose()
                    }),
            ).style({
                backgroundColor: '#221b18f5',
                borderRadius: 16,
                padding: 20,
                gap: 6,
            }),
        ).style({ left: 20, right: 20, top: 120 })

        this.scene.widgets(...this.baseWidgets, overlay)
    }

    hideOverlay(): void {
        this.scene.widgets(...this.baseWidgets)
    }
}
