import { UI } from './config'
import type { SidePadButtons } from './controls'

const SAFE_X = 64   // безопасный горизонтальный отступ от Dynamic Island / чёлки
const MODAL_X = 72  // безопасный отступ для диалогов и экранов 1-го лица

export type ChoiceItem = {
    id: string
    label: string
    onPick: () => void
}

export type DialogView = {
    badge?: string
    speaker: string
    text: string
    choices?: ChoiceItem[]
    nextLabel?: string
    onNext?: () => void
    onBack?: () => void
}

export type FactorySignals = {
    pressure: Signal<number>
    steam: Signal<number>
    stamina: Signal<number>
    hint: Signal<string>
    pressTarget: Signal<string>
}

export class Hud extends System<'hud', Scene2D> {
    private chapter = signal('')
    private title = signal('')
    private subtitle = signal('')
    private nearbyLabel = signal('')
    private ticketReady = signal(false)
    private hasSoldier = signal(false)

    private onInteractCb: (() => void) | null = null
    private onTicketCb: (() => void) | null = null

    private baseWidgets: UIWidget[] = []
    private padButtons!: SidePadButtons
    private holdButton: UIButton | null = null

    onAttach(): void {
        const header = UIWidget(
            UIColumn(
                UIText(() => this.chapter.value).style({ color: UI.accent, fontSize: 11 }),
                UIText(() => this.title.value).style({ color: UI.text, fontSize: 16 }),
                UIText(() => this.subtitle.value).style({ color: UI.muted, fontSize: 12 }),
            ).style({
                backgroundColor: UI.bgDark,
                borderRadius: 12,
                paddingVertical: 8,
                paddingHorizontal: 14,
                gap: 2,
            }),
        ).style({ top: 'safe-top', left: SAFE_X })

        const bagBtn = UIButton(
            UIText(() => {
                if (!this.ticketReady.value) return 'Карман: пусто'
                return this.hasSoldier.value ? 'Билет · Солдатик' : 'Билет'
            }).style({ color: UI.text, fontSize: 13 }),
        )
            .style({
                backgroundColor: UI.bgDark,
                borderRadius: 12,
                paddingVertical: 10,
                paddingHorizontal: 14,
                $pressed: { backgroundColor: UI.padPressed },
            })
            .named('open-ticket')
            .onClick(() => this.onTicketCb?.())

        const topRight = UIWidget(bagBtn).style({ top: 'safe-top', right: SAFE_X })

        const makeArrow = (glyph: string, name: string) =>
            UIButton(UIText(glyph).style({ color: UI.text, fontSize: 22 }))
                .style({
                    width: 52,
                    height: 48,
                    paddingHorizontal: 0,
                    paddingVertical: 0,
                    backgroundColor: UI.pad,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    $pressed: { backgroundColor: UI.padPressed },
                })
                .named(name)

        const left = makeArrow('←', 'pad-left')
        const right = makeArrow('→', 'pad-right')
        this.padButtons = { left, right }

        const moveWidget = UIWidget(
            UIRow(left, right).style({ gap: 10 }),
        ).style({ bottom: 22, left: SAFE_X })

        const actionBtn = UIButton(
            UIText(() => (this.nearbyLabel.value ? this.nearbyLabel.value : 'Иди по вагону (тап по полу)')).style({
                color: '#17120c',
                fontSize: 14,
            }),
        )
            .style({
                backgroundColor: UI.accent,
                borderRadius: 14,
                paddingVertical: 14,
                paddingHorizontal: 18,
                $pressed: { backgroundColor: UI.accentPressed },
            })
            .named('interact')
            .onClick(() => this.onInteractCb?.())

        const actionWidget = UIWidget(actionBtn).style({ bottom: 22, right: SAFE_X })

        this.baseWidgets = [header, topRight, moveWidget, actionWidget]
        this.scene.widgets(...this.baseWidgets)
    }

    getPadButtons(): SidePadButtons {
        return this.padButtons
    }

    isHoldPressed(): boolean {
        return Boolean(this.holdButton?.isPressed)
    }

    bindCallbacks(onInteract: () => void, onTicket: () => void): void {
        this.onInteractCb = onInteract
        this.onTicketCb = onTicket
    }

    setSceneHeader(chapter: string, title: string, subtitle: string): void {
        this.chapter.value = chapter
        this.title.value = title
        this.subtitle.value = subtitle
    }

    setNearby(label: string): void {
        this.nearbyLabel.value = label
    }

    setPocket(hasTicket: boolean, hasSoldier: boolean): void {
        this.ticketReady.value = hasTicket
        this.hasSoldier.value = hasSoldier
    }

    clearOverlay(): void {
        this.holdButton = null
        this.scene.widgets(...this.baseWidgets)
    }

    private setOverlay(overlay: UIWidget, keepHeader = true): void {
        this.holdButton = null
        if (keepHeader) {
            this.scene.widgets(this.baseWidgets[0], overlay)
        } else {
            this.scene.widgets(overlay)
        }
    }

    private makeBackButton(onBack: () => void): UIButton {
        return UIButton(UIText('← Назад').style({ color: UI.muted, fontSize: 13 }))
            .style({
                backgroundColor: UI.cardLight,
                borderRadius: 10,
                paddingVertical: 6,
                paddingHorizontal: 12,
                $pressed: { backgroundColor: UI.padPressed },
            })
            .named('fp-back')
            .onClick(onBack)
    }

    // --- 1-Е ЛИЦО: ДИАЛОГ / ПОВЕСТВОВАНИЕ ---
    showDialog(view: DialogView): void {
        const topRow = UIRow(
            UIText(view.badge ?? '1-Е ЛИЦО').style({ color: UI.accent, fontSize: 11 }),
            UISpacer(),
            ...(view.onBack ? [this.makeBackButton(view.onBack)] : []),
        ).style({ alignItems: 'center' })

        const choicesNodes = (view.choices ?? []).map((ch) =>
            UIButton(UIText(ch.label).style({ color: UI.text, fontSize: 14 }))
                .style({
                    backgroundColor: UI.cardLight,
                    borderRadius: 11,
                    paddingVertical: 10,
                    paddingHorizontal: 16,
                    alignItems: 'center',
                    $pressed: { backgroundColor: UI.padPressed },
                })
                .named(`choice-${ch.id}`)
                .onClick(ch.onPick),
        )

        const footer =
            choicesNodes.length > 0
                ? choicesNodes
                : [
                    UIButton(UIText(view.nextLabel ?? 'Дальше').style({ color: '#17120c', fontSize: 15 }))
                        .style({
                            backgroundColor: UI.accent,
                            borderRadius: 11,
                            paddingVertical: 10,
                            paddingHorizontal: 20,
                            alignItems: 'center',
                            $pressed: { backgroundColor: UI.accentPressed },
                        })
                        .named('dialog-next')
                        .onClick(() => view.onNext?.()),
                ]

        const overlay = UIWidget(
            UIColumn(
                topRow,
                UIText(view.speaker).style({ color: UI.accent, fontSize: 14, marginTop: 2 }),
                UIText(view.text).style({ color: UI.text, fontSize: 15, marginTop: 4 }),
                UIColumn(...footer).style({ gap: 6, marginTop: 10 }),
            ).style({
                backgroundColor: UI.card,
                borderRadius: 16,
                paddingHorizontal: 20,
                paddingVertical: 14,
                gap: 2,
            }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 18 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 1: МЯТЫЙ БИЛЕТ ---
    showTicketUnfold(
        leftOpen: boolean,
        rightOpen: boolean,
        onUnfoldLeft: () => void,
        onUnfoldRight: () => void,
        onDone: () => void,
        onBack: () => void,
    ): void {
        const unfolded = leftOpen && rightOpen

        const ticketVisual = unfolded
            ? UIColumn(
                UIText('СТЁРТАЯ ПЕЧАТЬ · [ ░ ░ ░ ]').style({ color: '#7a6345', fontSize: 12 }),
                UIText('«...ЕЧНАЯ»').style({ color: '#2b2013', fontSize: 26, marginTop: 6 }),
                UIText('Дата: [стерто] · Место: [стерто]').style({ color: '#6b563c', fontSize: 12, marginTop: 4 }),
            ).style({
                backgroundColor: '#efe3c6',
                borderRadius: 12,
                padding: 16,
                alignItems: 'center',
            })
            : UIRow(
                UIButton(UIText(leftOpen ? 'Развёрнуто ✓' : '← Потянуть левый край').style({ color: '#2b2013', fontSize: 14 }))
                    .style({
                        flex: 1,
                        backgroundColor: leftOpen ? '#efe3c6' : '#d6c59e',
                        borderRadius: 10,
                        paddingVertical: 20,
                        paddingHorizontal: 10,
                        alignItems: 'center',
                    })
                    .named('ticket-left')
                    .onClick(onUnfoldLeft),
                UIButton(UIText(rightOpen ? 'Развёрнуто ✓' : 'Потянуть правый край →').style({ color: '#2b2013', fontSize: 14 }))
                    .style({
                        flex: 1,
                        backgroundColor: rightOpen ? '#efe3c6' : '#d6c59e',
                        borderRadius: 10,
                        paddingVertical: 20,
                        paddingHorizontal: 10,
                        alignItems: 'center',
                    })
                    .named('ticket-right')
                    .onClick(onUnfoldRight),
            ).style({ gap: 8 })

        const overlay = UIWidget(
            UIColumn(
                UIRow(
                    UIText('1-Е ЛИЦО · БИЛЕТ').style({ color: UI.accent, fontSize: 12 }),
                    UISpacer(),
                    this.makeBackButton(onBack),
                ).style({ alignItems: 'center' }),
                UIText(unfolded ? 'Билет развёрнут. Всё стёрто, кроме обрывка слова.' : 'Билет сложен вдвое. Разверни края в стороны:').style({
                    color: UI.text,
                    fontSize: 14,
                    marginTop: 6,
                    marginBottom: 8,
                }),
                ticketVisual,
                ...(unfolded
                    ? [
                        UIButton(UIText('Убрать билет в карман').style({ color: '#17120c', fontSize: 15 }))
                            .style({
                                backgroundColor: UI.accent,
                                borderRadius: 12,
                                paddingVertical: 11,
                                marginTop: 10,
                                alignItems: 'center',
                            })
                            .named('ticket-take')
                            .onClick(onDone),
                    ]
                    : []),
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 18 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 1: СТАКАН С ЧАЕМ ---
    showTeaCloseUp(gripped: boolean, onGrip: () => void, onDone: () => void, onBack: () => void): void {
        const overlay = UIWidget(
            UIColumn(
                UIRow(
                    UIText('1-Е ЛИЦО · ПОДСТАКАННИК').style({ color: UI.accent, fontSize: 12 }),
                    UISpacer(),
                    this.makeBackButton(onBack),
                ).style({ alignItems: 'center' }),
                UIColumn(
                    UIText(gripped ? '✦ Звон ложечки · Тёплая вспышка ✦' : 'Гранёный стакан в подстаканнике').style({
                        color: gripped ? '#ffe8a3' : UI.text,
                        fontSize: 15,
                    }),
                    UIText(gripped ? '«Ещё горячий... Я же только проснулся.»' : 'Над чаем поднимается тонкий пар.').style({
                        color: UI.text,
                        fontSize: 14,
                        marginTop: 6,
                    }),
                ).style({
                    backgroundColor: gripped ? '#4a3519' : '#1d2433',
                    borderRadius: 12,
                    padding: 14,
                    marginTop: 8,
                    alignItems: 'center',
                }),
                UIButton(UIText(gripped ? 'Поставить стакан' : 'Обхватить подстаканник ладонями').style({ color: '#17120c', fontSize: 15 }))
                    .style({
                        backgroundColor: UI.accent,
                        borderRadius: 12,
                        paddingVertical: 11,
                        marginTop: 10,
                        alignItems: 'center',
                    })
                    .named('tea-action')
                    .onClick(gripped ? onDone : onGrip),
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 18 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 1: ГАЗЕТА ---
    showNewspaper(focused: boolean, onFocus: () => void, onClose: () => void): void {
        const bodyText = focused
            ? '▓▒░ …поезд отправля░░ся в… ░▒▓\n…не забывай, ты обещал верн░░░ся…\n(В голове звучит приглушённый знакомый голос)'
            : 'ВЕЧЕРНИЙ ВЫПУСК · 19░░ ГОД\nПолоса новостей о городском заводе и смене маршрутов.\nСтрочки дрожат, когда пытаешься прочитать дату.'

        const overlay = UIWidget(
            UIColumn(
                UIRow(
                    UIText('1-Е ЛИЦО · РАЗВОРОТ ГАЗЕТЫ').style({ color: '#5c4b36', fontSize: 12 }),
                    UISpacer(),
                    UIButton(UIText('Отложить').style({ color: '#f4efe6', fontSize: 13 }))
                        .style({ backgroundColor: '#403428', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 })
                        .named('paper-close')
                        .onClick(onClose),
                ).style({ alignItems: 'center' }),
                UIText(bodyText).style({ color: '#2b2218', fontSize: 15, marginTop: 12 }),
                UIButton(UIText(focused ? 'Буквы снова плывут…' : 'Попытаться сфокусироваться на тексте').style({ color: '#f4efe6', fontSize: 14 }))
                    .style({
                        backgroundColor: '#594734',
                        borderRadius: 10,
                        paddingVertical: 11,
                        marginTop: 14,
                        alignItems: 'center',
                    })
                    .named('paper-focus')
                    .onClick(onFocus),
            ).style({ backgroundColor: '#dfd3bc', borderRadius: 16, paddingHorizontal: 22, paddingVertical: 16 }),
        ).style({ left: MODAL_X, right: MODAL_X, top: 28 })

        this.setOverlay(overlay, false)
    }

    // --- СЦЕНА 1: ЗАПОТЕВШЕЕ ЗЕРКАЛО ---
    showFogMirror(wiped: boolean[], flashOld: boolean, onWipe: (idx: number) => void, onBack: () => void): void {
        const count = wiped.filter(Boolean).length

        const makeRow = (start: number) =>
            UIRow(
                ...[0, 1, 2].map((off) => {
                    const i = start + off
                    const clear = wiped[i]
                    return UIButton(
                        UIText(flashOld && i === 4 ? 'С Е Д И Н А' : clear ? '·' : '≈≈').style({
                            color: flashOld ? '#ffffff' : clear ? '#6e8ba3' : '#b7d0e3',
                            fontSize: flashOld && i === 4 ? 12 : 16,
                        }),
                    )
                        .style({
                            flex: 1,
                            height: 44,
                            backgroundColor: flashOld ? '#3b4b5c' : clear ? '#243547' : '#8aa5ba',
                            borderRadius: 8,
                            alignItems: 'center',
                            justifyContent: 'center',
                        })
                        .named(`fog-${i}`)
                        .onClick(() => onWipe(i))
                }),
            ).style({ gap: 6 })

        const overlay = UIWidget(
            UIColumn(
                UIRow(
                    UIText(`1-Е ЛИЦО · ЗЕРКАЛО (${count}/6)`).style({ color: UI.accent, fontSize: 12 }),
                    UISpacer(),
                    this.makeBackButton(onBack),
                ).style({ alignItems: 'center' }),
                UIText(
                    flashOld
                        ? 'На долю секунды в тумане мелькнул силуэт старика… и стекло снова затянуло.'
                        : 'Нажимай по запотевшим участкам стекла, чтобы стереть туман:',
                ).style({ color: UI.text, fontSize: 14, marginTop: 6, marginBottom: 8 }),
                UIColumn(makeRow(0), makeRow(3), makeRow(6)).style({ gap: 6 }),
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 2: МЕНЮ ДЕТСТВА ---
    showDiningMenu(
        selectedDish: string | null,
        onPickDish: (dish: string) => void,
        onStartTea: () => void,
        onBack: () => void,
    ): void {
        const items = [
            { id: 'borsch', name: 'Домашний борщ', note: '«со сметаной и горбушкой»' },
            { id: 'oladyi', name: 'Оладьи со сгущёнкой', note: '«как в воскресенье утром»' },
            { id: 'tea_lemon', name: 'Чай с лимоном', note: '«три ложки сахара»' },
        ]

        const rows = items.map((it) => {
            const picked = selectedDish === it.name
            return UIButton(
                UIColumn(
                    UIText(it.name).style({ color: picked ? '#17120c' : UI.text, fontSize: 15 }),
                    ...(picked ? [UIText(it.note).style({ color: '#452c14', fontSize: 12 })] : []),
                ).style({ alignItems: 'center', gap: 2 }),
            )
                .style({
                    backgroundColor: picked ? '#f2cf83' : UI.cardLight,
                    borderRadius: 11,
                    paddingVertical: 9,
                    paddingHorizontal: 14,
                    alignItems: 'center',
                })
                .named(`menu-${it.id}`)
                .onClick(() => onPickDish(it.name))
        })

        const overlay = UIWidget(
            UIColumn(
                UIRow(
                    UIText('1-Е ЛИЦО · МЕНЮ').style({ color: UI.accent, fontSize: 12 }),
                    UISpacer(),
                    this.makeBackButton(onBack),
                ).style({ alignItems: 'center' }),
                UIText('Нажми на блюдо, чтобы вспомнить вкус:').style({ color: UI.muted, fontSize: 13, marginTop: 4, marginBottom: 6 }),
                UIColumn(...rows).style({ gap: 6 }),
                ...(selectedDish
                    ? [
                        UIButton(UIText('Пообедать и размешать чай →').style({ color: '#17120c', fontSize: 14 }))
                            .style({
                                backgroundColor: UI.accent,
                                borderRadius: 11,
                                paddingVertical: 10,
                                marginTop: 8,
                                alignItems: 'center',
                            })
                            .named('menu-eat')
                            .onClick(onStartTea),
                    ]
                    : []),
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 2: РАЗМЕШИВАНИЕ САХАРА + ОЛОВЯННЫЙ СОЛДАТИК ---
    showDiningStir(
        step: number,
        glassLifted: boolean,
        onStirZone: (zone: number) => void,
        onLiftGlass: () => void,
        onTakeSoldier: () => void,
    ): void {
        const doneStir = step >= 8
        const nextZone = step % 4

        const makeZone = (z: number, label: string) =>
            UIButton(UIText(label).style({ color: nextZone === z ? '#17120c' : UI.text, fontSize: 16 }))
                .style({
                    width: 68,
                    height: 38,
                    backgroundColor: nextZone === z ? UI.accent : UI.cardLight,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                })
                .named(`stir-${z}`)
                .onClick(() => onStirZone(z))

        let content: UINode
        if (!doneStir) {
            content = UIColumn(
                UIText(`Размешай сахар по часовой стрелке (${step}/8):`).style({ color: UI.text, fontSize: 14 }),
                UIColumn(
                    makeZone(0, '↑'),
                    UIRow(makeZone(3, '←'), UIText('☕').style({ color: UI.accent, fontSize: 20 }), makeZone(1, '→')).style({
                        gap: 14,
                        alignItems: 'center',
                    }),
                    makeZone(2, '↓'),
                ).style({ alignItems: 'center', gap: 6, marginTop: 8 }),
            ).style({ alignItems: 'center' })
        } else if (!glassLifted) {
            content = UIColumn(
                UIText('Голос матери: «Не торопись, ешь спокойно. Успеешь ещё нагуляться.»').style({
                    color: '#ffe3a3',
                    fontSize: 15,
                }),
                UIText('Стакан пуст, но под дном что-то блестит…').style({ color: UI.muted, fontSize: 13, marginTop: 6 }),
                UIButton(UIText('↑ Поднять пустой стакан').style({ color: '#17120c', fontSize: 15 }))
                    .style({
                        backgroundColor: UI.accent,
                        borderRadius: 11,
                        paddingVertical: 11,
                        paddingHorizontal: 18,
                        marginTop: 10,
                        alignItems: 'center',
                    })
                    .named('lift-glass')
                    .onClick(onLiftGlass),
            )
        } else {
            content = UIColumn(
                UIText('ЯКОРЬ ПАМЯТИ').style({ color: UI.accent, fontSize: 12 }),
                UIText('Под стаканом лежит маленький оловянный солдатик со сколотой краской.').style({
                    color: UI.text,
                    fontSize: 15,
                    marginTop: 4,
                }),
                UIButton(UIText('Забрать солдатика с собой').style({ color: '#17120c', fontSize: 15 }))
                    .style({
                        backgroundColor: UI.accent,
                        borderRadius: 11,
                        paddingVertical: 11,
                        marginTop: 10,
                        alignItems: 'center',
                    })
                    .named('take-soldier')
                    .onClick(onTakeSoldier),
            )
        }

        const overlay = UIWidget(
            UIColumn(
                UIText('1-Е ЛИЦО · СТОЛИК В РЕСТОРАНЕ').style({ color: UI.accent, fontSize: 12, marginBottom: 6 }),
                content,
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 3: КАССЕТНЫЙ ПЛЕЕР ---
    showCassettePlayer(progressSig: Signal<number>, statusSig: Signal<string>, onBack: () => void): void {
        const holdBtn = UIButton(
            UIText('⏪ УДЕРЖИВАТЬ ПЕРЕМОТКУ').style({ color: '#17120c', fontSize: 15 }),
        )
            .style({
                backgroundColor: UI.accent,
                borderRadius: 12,
                paddingVertical: 14,
                marginTop: 12,
                alignItems: 'center',
                $pressed: { backgroundColor: '#ffcf73' },
            })
            .named('cassette-hold')

        const overlay = UIWidget(
            UIColumn(
                UIRow(
                    UIText('1-Е ЛИЦО · КАССЕТНЫЙ ПЛЕЕР').style({ color: UI.accent, fontSize: 12 }),
                    UISpacer(),
                    this.makeBackButton(onBack),
                ).style({ alignItems: 'center' }),
                UIText('Зажми и держи перемотку, пока шум не станет чистой мелодией:').style({
                    color: UI.text,
                    fontSize: 14,
                    marginTop: 6,
                }),
                UIText(() => statusSig.value).style({ color: '#ff9ec2', fontSize: 14, marginTop: 8 }),
                UIText(() => {
                    const pct = Math.round(progressSig.value * 100)
                    const filled = Math.round(progressSig.value * 12)
                    return `[${'█'.repeat(filled)}${'░'.repeat(12 - filled)}] ${pct}%`
                }).style({ color: UI.accent, fontSize: 14, marginTop: 4 }),
                holdBtn,
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 18 })

        this.setOverlay(overlay)
        this.holdButton = holdBtn
    }

    // --- СЦЕНА 3: НАСТРОЙКА ГИТАРЫ ---
    showGuitarTuner(
        pegs: [number, number, number],
        targets: [number, number, number],
        onAdjust: (idx: number, delta: number) => void,
        onDone: () => void,
        onBack: () => void,
    ): void {
        const allTuned = pegs.every((v, i) => v === targets[i])
        const names = ['Струна 1 (E)', 'Струна 2 (B)', 'Струна 3 (G)']

        const rows = [0, 1, 2].map((i) => {
            const ok = pegs[i] === targets[i]
            const hint = ok ? '✓ ЧИСТО' : pegs[i] < targets[i] ? 'Ниже (подтяни ↑)' : 'Выше (ослабь ↓)'
            return UIRow(
                UIColumn(
                    UIText(names[i]).style({ color: UI.text, fontSize: 13 }),
                    UIText(hint).style({ color: ok ? UI.ok : UI.muted, fontSize: 12 }),
                ).style({ flex: 1 }),
                UIButton(UIText('↓').style({ color: UI.text, fontSize: 16 }))
                    .style({ width: 42, height: 34, backgroundColor: UI.cardLight, borderRadius: 8, alignItems: 'center', justifyContent: 'center' })
                    .named(`peg-${i}-down`)
                    .onClick(() => onAdjust(i, -1)),
                UIButton(UIText('↑').style({ color: UI.text, fontSize: 16 }))
                    .style({ width: 42, height: 34, backgroundColor: UI.cardLight, borderRadius: 8, alignItems: 'center', justifyContent: 'center' })
                    .named(`peg-${i}-up`)
                    .onClick(() => onAdjust(i, 1)),
            ).style({ gap: 8, alignItems: 'center', backgroundColor: '#1a1f2e', borderRadius: 10, paddingVertical: 6, paddingHorizontal: 10 })
        })

        const overlay = UIWidget(
            UIColumn(
                UIRow(
                    UIText('1-Е ЛИЦО · ГИТАРА').style({ color: UI.accent, fontSize: 12 }),
                    UISpacer(),
                    this.makeBackButton(onBack),
                ).style({ alignItems: 'center' }),
                UIText('Подкрути 3 колка, пока каждая струна не зазвучит чисто:').style({
                    color: UI.text,
                    fontSize: 13,
                    marginTop: 4,
                    marginBottom: 6,
                }),
                UIColumn(...rows).style({ gap: 6 }),
                ...(allTuned
                    ? [
                        UIButton(UIText('Сыграть аккорд памяти').style({ color: '#17120c', fontSize: 14 }))
                            .style({ backgroundColor: UI.ok, borderRadius: 11, paddingVertical: 10, marginTop: 8, alignItems: 'center' })
                            .named('guitar-done')
                            .onClick(onDone),
                    ]
                    : []),
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 14 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 3: ПОРВАННОЕ ФОТО ДРУЗЕЙ ---
    showPhotoPuzzle(placed: boolean[], onPlace: (idx: number) => void, onDone: () => void, onBack: () => void): void {
        const allDone = placed.every(Boolean)
        const labels = ['Двор и скамейка', 'Чья-то рука на плече', 'Гитара у стены', 'Подпись «Лето 89»']

        const pieces = labels.map((label, i) =>
            UIButton(UIText(placed[i] ? `✓ ${label}` : `+ Положить фрагмент: ${label}`).style({ color: placed[i] ? '#17120c' : UI.text, fontSize: 13 }))
                .style({
                    backgroundColor: placed[i] ? '#dfd4c1' : UI.cardLight,
                    borderRadius: 10,
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    alignItems: 'center',
                })
                .named(`photo-${i}`)
                .onClick(() => onPlace(i)),
        )

        const overlay = UIWidget(
            UIColumn(
                UIRow(
                    UIText('1-Е ЛИЦО · ПОРВАННОЕ ФОТО').style({ color: UI.accent, fontSize: 12 }),
                    UISpacer(),
                    this.makeBackButton(onBack),
                ).style({ alignItems: 'center' }),
                UIText(
                    allDone
                        ? 'Снимок сложен целиком… но лица друзей на нём полностью стёрты временем.'
                        : 'Собери 4 фрагмента фотографии в центр стола:',
                ).style({ color: UI.text, fontSize: 13, marginTop: 6, marginBottom: 8 }),
                UIColumn(...pieces).style({ gap: 6 }),
                ...(allDone
                    ? [
                        UIButton(UIText('Положить снимок на стол').style({ color: '#17120c', fontSize: 14 }))
                            .style({ backgroundColor: UI.accent, borderRadius: 11, paddingVertical: 10, marginTop: 8, alignItems: 'center' })
                            .named('photo-done')
                            .onClick(onDone),
                    ]
                    : []),
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 14 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 4: ПАРОВАЯ ПАНЕЛЬ ЗАВОДА ---
    showFactoryPanel(
        sigs: FactorySignals,
        onValve: () => void,
        onLever: () => void,
        onPress: () => void,
    ): void {
        const bar = (v: number) => {
            const clamped = Math.max(0, Math.min(1, v))
            const n = Math.round(clamped * 10)
            return `${'█'.repeat(n)}${'░'.repeat(10 - n)}`
        }

        const overlay = UIWidget(
            UIColumn(
                UIText('1-Е ЛИЦО · ПАРОВАЯ ПАНЕЛЬ ЗАВОДА').style({ color: UI.danger, fontSize: 12 }),
                UIText(() => `СИЛЫ: [${bar(sigs.stamina.value)}] ${Math.round(sigs.stamina.value * 100)}%`).style({
                    color: UI.accent,
                    fontSize: 13,
                    marginTop: 4,
                }),
                UIText(() => `ДАВЛЕНИЕ: [${bar(sigs.pressure.value)}]  ·  ПАР: [${bar(sigs.steam.value)}]`).style({
                    color: UI.text,
                    fontSize: 12,
                    marginTop: 2,
                }),
                UIText(() => sigs.hint.value).style({ color: UI.muted, fontSize: 13, marginTop: 6, marginBottom: 8 }),
                UIRow(
                    UIButton(
                        UIColumn(
                            UIText('⟳ ВЕНТИЛЬ').style({ color: UI.text, fontSize: 13 }),
                            UIText('Крутить').style({ color: UI.muted, fontSize: 11 }),
                        ).style({ alignItems: 'center' }),
                    )
                        .style({
                            flex: 1,
                            backgroundColor: '#3a2222',
                            borderRadius: 12,
                            paddingVertical: 14,
                            alignItems: 'center',
                            $pressed: { backgroundColor: '#663333' },
                        })
                        .named('fac-valve')
                        .onClick(onValve),
                    UIButton(
                        UIColumn(
                            UIText('↓ РЫЧАГ').style({ color: '#17120c', fontSize: 13 }),
                            UIText('Сброс пара').style({ color: '#3b260b', fontSize: 11 }),
                        ).style({ alignItems: 'center' }),
                    )
                        .style({
                            flex: 1,
                            backgroundColor: UI.accent,
                            borderRadius: 12,
                            paddingVertical: 14,
                            alignItems: 'center',
                            $pressed: { backgroundColor: UI.accentPressed },
                        })
                        .named('fac-lever')
                        .onClick(onLever),
                    UIButton(
                        UIColumn(
                            UIText('■ ПРЕСС').style({ color: UI.text, fontSize: 13 }),
                            UIText(() => sigs.pressTarget.value).style({ color: '#ffb8b8', fontSize: 11 }),
                        ).style({ alignItems: 'center' }),
                    )
                        .style({
                            flex: 1,
                            backgroundColor: UI.danger,
                            borderRadius: 12,
                            paddingVertical: 14,
                            alignItems: 'center',
                            $pressed: { backgroundColor: '#ff6b6b' },
                        })
                        .named('fac-press')
                        .onClick(onPress),
                ).style({ gap: 8 }),
            ).style({ backgroundColor: '#121317f5', borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 5: ПРОБИТИЕ БИЛЕТА «ДОМОЙ» ---
    showTicketPunch(punched: boolean, onSwipeUp: () => void, onContinue: () => void): void {
        const overlay = UIWidget(
            UIColumn(
                UIText('1-Е ЛИЦО · БИЛЕТ').style({ color: '#7db7d9', fontSize: 12 }),
                UIColumn(
                    UIText(punched ? '◉ ПРОБИТО КОМПОСТЕРОМ · ЩЁЛК!' : 'БИЛЕТ · CLACK-CLACK').style({
                        color: punched ? '#2e6b4e' : '#6b563c',
                        fontSize: 12,
                    }),
                    UIText('ДОМОЙ').style({ color: '#1c1711', fontSize: 28, marginTop: 4 }),
                    UIText('КОНЕЧНАЯ СТАНЦИЯ').style({ color: '#5c4b36', fontSize: 12, marginTop: 2 }),
                ).style({
                    backgroundColor: '#f5ebd6',
                    borderRadius: 12,
                    padding: 16,
                    marginTop: 8,
                    alignItems: 'center',
                }),
                UIButton(UIText(punched ? 'Слушать Проводницу' : '↑ Протянуть билет').style({ color: '#17120c', fontSize: 15 }))
                    .style({
                        backgroundColor: UI.accent,
                        borderRadius: 12,
                        paddingVertical: 11,
                        marginTop: 10,
                        alignItems: 'center',
                    })
                    .named('punch-ticket')
                    .onClick(punched ? onContinue : onSwipeUp),
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 18 })

        this.setOverlay(overlay)
    }

    // --- СЦЕНА 6: ГЛАВНЫЙ РЫЧАГ ТОРМОЗА ---
    showBrakeLever(stage: number, onPullDown: () => void): void {
        const labels = [
            'Положить ладонь на рычаг и потянуть вниз ↓',
            'Потянуть ниже… стук колёс замедляется ↓',
            'Ещё немного… поезд почти замер ↓',
            'Остановить состав ↓',
        ]
        const bar = '█'.repeat(stage * 3) + '░'.repeat((4 - stage) * 3)

        const overlay = UIWidget(
            UIColumn(
                UIText('1-Е ЛИЦО · КАБИНА МАШИНИСТА').style({ color: '#6b9ab8', fontSize: 12 }),
                UIText(`ТОРМОЗ: [${bar}]`).style({ color: UI.text, fontSize: 16, marginTop: 6 }),
                UIText('За огромным стеклом — только тёплый белый свет.').style({ color: UI.muted, fontSize: 14, marginTop: 4 }),
                UIButton(UIText(labels[Math.min(stage, 3)]).style({ color: '#ffffff', fontSize: 15 }))
                    .style({
                        backgroundColor: UI.danger,
                        borderRadius: 12,
                        paddingVertical: 14,
                        marginTop: 12,
                        alignItems: 'center',
                        $pressed: { backgroundColor: '#b53838' },
                    })
                    .named('brake-pull')
                    .onClick(onPullDown),
            ).style({ backgroundColor: UI.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14 }),
        ).style({ left: MODAL_X, right: MODAL_X, bottom: 18 })

        this.setOverlay(overlay)
    }

    // --- ПРОСМОТР КАРМАНА / БИЛЕТА ---
    showPocketModal(ticketTitle: string, notes: string[], hasSoldier: boolean, onClose: () => void): void {
        const noteNodes =
            notes.length > 0
                ? notes.map((n) => UIText(`• ${n}`).style({ color: '#3b2d1c', fontSize: 13 }))
                : [UIText('Чернила стёрты. Видно только «...ЕЧНАЯ».').style({ color: '#6b563c', fontSize: 13 })]

        const overlay = UIWidget(
            UIColumn(
                UIText(`БИЛЕТ · ${ticketTitle}`).style({ color: '#2b2013', fontSize: 17 }),
                ...(hasSoldier ? [UIText('★ В кармане: оловянный солдатик').style({ color: '#5c3d1e', fontSize: 13, marginTop: 4 })] : []),
                UIColumn(...noteNodes).style({ gap: 4, marginTop: 8 }),
                UIButton(UIText('Убрать в карман').style({ color: '#f4efe6', fontSize: 14 }))
                    .style({ backgroundColor: '#3b2d1c', borderRadius: 10, paddingVertical: 10, marginTop: 12, alignItems: 'center' })
                    .named('close-pocket')
                    .onClick(onClose),
            ).style({ backgroundColor: '#efe3c6', borderRadius: 16, paddingHorizontal: 22, paddingVertical: 16 }),
        ).style({ left: MODAL_X, right: MODAL_X, top: 24 })

        this.setOverlay(overlay, false)
    }

    // --- ФИНАЛ: БЕЛЫЙ СВЕТ И ТИТРЫ ---
    showWhiteFade(): void {
        const white = UIWidget(
            UIColumn(
                UIText('…').style({ color: '#9ab0bf', fontSize: 28 }),
            ).style({ flex: 1, alignItems: 'center', justifyContent: 'center' }),
        ).style({ top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#ffffff' })
        this.setOverlay(white, false)
    }

    showCredits(summaryLines: string[], onReplay: () => void): void {
        const screen = UIWidget(
            UIColumn(
                UIText('CLACK-CLACK').style({ color: '#2a333d', fontSize: 26 }),
                UIText('THE LONG WAY HOME').style({ color: '#6b7b8c', fontSize: 12, marginTop: 2 }),
                UIColumn(
                    UIText('◉ ПРОБИТЫЙ БИЛЕТ · ДОМОЙ').style({ color: '#59452d', fontSize: 12 }),
                    ...summaryLines.map((l) => UIText(`• ${l}`).style({ color: '#2b2116', fontSize: 13 })),
                ).style({
                    backgroundColor: '#f5ebd6',
                    borderRadius: 12,
                    paddingHorizontal: 18,
                    paddingVertical: 12,
                    gap: 4,
                    marginTop: 14,
                }),
                UIText('Конечная. Спасибо, что прошёл этот путь.').style({ color: '#4c5c6b', fontSize: 13, marginTop: 12 }),
                UIButton(UIText('Сесть в поезд снова').style({ color: '#ffffff', fontSize: 14 }))
                    .style({
                        backgroundColor: '#2a333d',
                        borderRadius: 12,
                        paddingVertical: 11,
                        paddingHorizontal: 22,
                        marginTop: 14,
                        alignItems: 'center',
                    })
                    .named('replay')
                    .onClick(onReplay),
            ).style({ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: MODAL_X, paddingVertical: 16 }),
        ).style({ top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#fafdff' })

        this.setOverlay(screen, false)
    }
}