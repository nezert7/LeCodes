import { UI } from './config'
import type { SidePadButtons } from './controls'

const SAFE_X = 64
const MODAL_X = 72

const ARROW_LEFT_SRC = asset('../assets/art/train_wide/layers/ui_arrow_left.png')
const ARROW_RIGHT_SRC = asset('../assets/art/train_wide/layers/ui_arrow_right.png')
const TICKET_ICON_SRC = asset('../assets/art/train_wide/layers/ui_ticket.png')

const DEVELOPERS = [
  'Костя «nezert7» Никонов',
  'Маша «linlin» Елина',
  'Егор «EgorkaChi» Чермаков',
]

type TextOpts = {
  color?: string
  fontSize?: number
  marginTop?: number
  marginBottom?: number
}

const pxText = (content: string | (() => string), opts: TextOpts = {}) =>
  UIText(content).style({
    fontFamily: UI.font,
    color: UI.text,
    fontSize: 14,
    ...opts,
  })

const panelStyle = (bg: string = UI.card, hi: string = UI.borderLight, lo: string = UI.borderDark) => ({
  backgroundColor: bg,
  borderRadius: 0,
  borderTopWidth: 2,
  borderLeftWidth: 2,
  borderBottomWidth: 3,
  borderRightWidth: 3,
  borderTopColor: hi,
  borderLeftColor: hi,
  borderBottomColor: lo,
  borderRightColor: lo,
})

const btnStyle = (
  bg: string,
  hi: string,
  lo: string,
  pressedBg: string,
  extra: Record<string, unknown> = {},
) => ({
  backgroundColor: bg,
  borderRadius: 0,
  borderTopWidth: 2,
  borderLeftWidth: 2,
  borderBottomWidth: 3,
  borderRightWidth: 3,
  borderTopColor: hi,
  borderLeftColor: hi,
  borderBottomColor: lo,
  borderRightColor: lo,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  ...extra,
  $pressed: {
    backgroundColor: pressedBg,
    borderTopColor: lo,
    borderLeftColor: lo,
    borderBottomColor: hi,
    borderRightColor: hi,
  },
})

const brassBtn = (extra: Record<string, unknown> = {}) =>
  btnStyle(UI.brass, UI.brassLight, UI.brassDark, UI.brassPressed, extra)

const darkBtn = (extra: Record<string, unknown> = {}) =>
  btnStyle(UI.cardLight, UI.borderLight, UI.borderDark, UI.cardPressed, extra)

const dangerBtn = (extra: Record<string, unknown> = {}) =>
  btnStyle(UI.danger, UI.dangerLight, UI.dangerDark, UI.dangerPressed, extra)

const okBtn = (extra: Record<string, unknown> = {}) =>
  btnStyle(UI.ok, UI.okLight, UI.okDark, UI.okDark, extra)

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
  private nearbyLabel = signal('')
  private ticketReady = signal(false)
  private hasSoldier = signal(false)

  private onInteractCb: (() => void) | null = null
  private onTicketCb: (() => void) | null = null

  private baseWidgets: UIWidget[] = []
  private padButtons!: SidePadButtons
  private holdButton: UIButton | null = null

  onAttach(): void {
    const bagBtn = UIButton(
      UIRow(
        UIImage(TICKET_ICON_SRC).style({ width: 18, height: 18 }),
        pxText(
          () => {
            if (!this.ticketReady.value) return 'КАРМАН'
            return this.hasSoldier.value ? 'БИЛЕТ + СОЛДАТИК' : 'БИЛЕТ'
          },
          { color: UI.text, fontSize: 13 },
        ),
      ).style({ gap: 8, alignItems: 'center' }),
    )
      .style(
        darkBtn({
          backgroundColor: UI.bgDark,
          paddingVertical: 8,
          paddingHorizontal: 12,
        }),
      )
      .named('open-ticket')
      .onClick(() => this.onTicketCb?.())

    const topRight = UIWidget(bagBtn).style({ top: 'safe-top', right: SAFE_X })

    const makeArrow = (src: string, name: string) =>
      UIButton(UIImage(src).style({ width: 24, height: 24 }))
        .style(
          btnStyle(UI.pad, UI.borderLight, UI.borderDark, UI.padPressed, {
            width: 54,
            height: 48,
            paddingHorizontal: 0,
            paddingVertical: 0,
          }),
        )
        .named(name)

    const left = makeArrow(ARROW_LEFT_SRC, 'pad-left')
    const right = makeArrow(ARROW_RIGHT_SRC, 'pad-right')
    this.padButtons = { left, right }

    const moveWidget = UIWidget(
      UIRow(left, right).style({ gap: 10 }),
    ).style({ bottom: 20, left: SAFE_X })

    const actionBtn = UIButton(
      pxText(() => `[ ! ] ${this.nearbyLabel.value}`, { color: '#1c1208', fontSize: 14 }),
    )
      .style({
        ...brassBtn({
          paddingVertical: 12,
          paddingHorizontal: 18,
        }),
        display: () => (this.nearbyLabel.value ? 'flex' : 'none'),
      })
      .named('interact')
      .onClick(() => this.onInteractCb?.())

    const actionWidget = UIWidget(actionBtn).style({ bottom: 20, right: SAFE_X })

    this.baseWidgets = [topRight, moveWidget, actionWidget]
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

  setSceneHeader(_chapter: string, _title: string, _subtitle: string): void {
    // Поле в левом верхнем углу убрано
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

  private setOverlay(overlay: UIWidget): void {
    this.holdButton = null
    this.scene.widgets(overlay)
  }

  private makeBackButton(onBack: () => void): UIButton {
    return UIButton(pxText('< НАЗАД', { color: UI.muted, fontSize: 12 }))
      .style(
        darkBtn({
          paddingVertical: 5,
          paddingHorizontal: 10,
        }),
      )
      .named('fp-back')
      .onClick(onBack)
  }

  // --- 1-Е ЛИЦО: ДИАЛОГ / ПОВЕСТВОВАНИЕ ---
  showDialog(view: DialogView): void {
    const topRow = UIRow(
      pxText(view.badge ?? '1-Е ЛИЦО', { color: UI.brass, fontSize: 11 }),
      UISpacer(),
      ...(view.onBack ? [this.makeBackButton(view.onBack)] : []),
    ).style({ alignItems: 'center' })

    const choicesNodes = (view.choices ?? []).map((ch) =>
      UIButton(pxText(`> ${ch.label}`, { color: UI.text, fontSize: 14 }))
        .style(
          darkBtn({
            paddingVertical: 9,
            paddingHorizontal: 14,
          }),
        )
        .named(`choice-${ch.id}`)
        .onClick(ch.onPick),
    )

    const footer =
      choicesNodes.length > 0
        ? choicesNodes
        : [
            UIButton(pxText(view.nextLabel ?? 'ДАЛЬШЕ >', { color: '#1c1208', fontSize: 14 }))
              .style(
                brassBtn({
                  paddingVertical: 10,
                  paddingHorizontal: 20,
                }),
              )
              .named('dialog-next')
              .onClick(() => view.onNext?.()),
          ]

    const overlay = UIWidget(
      UIColumn(
        topRow,
        pxText(view.speaker, { color: UI.brass, fontSize: 14, marginTop: 2 }),
        pxText(view.text, { color: UI.text, fontSize: 14, marginTop: 4 }),
        UIColumn(...footer).style({ gap: 6, marginTop: 10 }),
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
        gap: 2,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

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
          pxText('СТЕРТАЯ ПЕЧАТЬ [ ### ]', { color: UI.paperMuted, fontSize: 12 }),
          pxText('«...ЕЧНАЯ»', { color: UI.paperInk, fontSize: 24, marginTop: 6 }),
          pxText('ДАТА: [---]  МЕСТО: [---]', { color: UI.paperMuted, fontSize: 12, marginTop: 4 }),
        ).style({
          ...panelStyle(UI.paper, UI.paperLight, UI.paperDark),
          padding: 14,
          alignItems: 'center',
        })
      : UIRow(
          UIButton(pxText(leftOpen ? '[ OK ] РАЗВЕРНУТО' : '<< ЛЕВЫЙ КРАЙ', { color: UI.paperInk, fontSize: 13 }))
            .style(
              btnStyle(
                leftOpen ? UI.paper : '#d4c196',
                UI.paperLight,
                UI.paperDark,
                '#c2ae82',
                { flex: 1, paddingVertical: 18, paddingHorizontal: 10 },
              ),
            )
            .named('ticket-left')
            .onClick(onUnfoldLeft),
          UIButton(pxText(rightOpen ? '[ OK ] РАЗВЕРНУТО' : 'ПРАВЫЙ КРАЙ >>', { color: UI.paperInk, fontSize: 13 }))
            .style(
              btnStyle(
                rightOpen ? UI.paper : '#d4c196',
                UI.paperLight,
                UI.paperDark,
                '#c2ae82',
                { flex: 1, paddingVertical: 18, paddingHorizontal: 10 },
              ),
            )
            .named('ticket-right')
            .onClick(onUnfoldRight),
        ).style({ gap: 8 })

    const overlay = UIWidget(
      UIColumn(
        UIRow(
          pxText('1-Е ЛИЦО · БИЛЕТ', { color: UI.brass, fontSize: 12 }),
          UISpacer(),
          this.makeBackButton(onBack),
        ).style({ alignItems: 'center' }),
        pxText(
          unfolded ? 'Билет развёрнут. Всё стёрто, кроме обрывка слова.' : 'Билет сложен вдвое. Разверни края в стороны:',
          { color: UI.text, fontSize: 14, marginTop: 6, marginBottom: 8 },
        ),
        ticketVisual,
        ...(unfolded
          ? [
              UIButton(pxText('УБРАТЬ БИЛЕТ В КАРМАН', { color: '#1c1208', fontSize: 14 }))
                .style(brassBtn({ paddingVertical: 10, marginTop: 10 }))
                .named('ticket-take')
                .onClick(onDone),
            ]
          : []),
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

    this.setOverlay(overlay)
  }

  // --- СЦЕНА 1: СТАКАН С ЧАЕМ ---
  showTeaCloseUp(gripped: boolean, onGrip: () => void, onDone: () => void, onBack: () => void): void {
    const overlay = UIWidget(
      UIColumn(
        UIRow(
          pxText('1-Е ЛИЦО · ПОДСТАКАННИК', { color: UI.brass, fontSize: 12 }),
          UISpacer(),
          this.makeBackButton(onBack),
        ).style({ alignItems: 'center' }),
        UIColumn(
          pxText(gripped ? '* ЗВОН ЛОЖЕЧКИ · ТЕПЛАЯ ВСПЫШКА *' : 'Гранёный стакан в подстаканнике', {
            color: gripped ? '#ffe8a3' : UI.text,
            fontSize: 14,
          }),
          pxText(gripped ? '«Ещё горячий... Я же только проснулся.»' : 'Над чаем поднимается тонкий пар.', {
            color: UI.text,
            fontSize: 14,
            marginTop: 6,
          }),
        ).style({
          ...panelStyle(gripped ? '#4a3519' : '#241c21', gripped ? UI.brass : UI.borderLight, UI.borderDark),
          padding: 14,
          marginTop: 8,
          alignItems: 'center',
        }),
        UIButton(
          pxText(gripped ? 'ПОСТАВИТЬ СТАКАН' : 'ОБХВАТИТЬ ПОДСТАКАННИК ЛАДОНЯМИ', {
            color: '#1c1208',
            fontSize: 14,
          }),
        )
          .style(brassBtn({ paddingVertical: 11, marginTop: 10 }))
          .named('tea-action')
          .onClick(gripped ? onDone : onGrip),
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

    this.setOverlay(overlay)
  }

  // --- СЦЕНА 1: ГАЗЕТА ---
  showNewspaper(focused: boolean, onFocus: () => void, onClose: () => void): void {
    const bodyText = focused
      ? '### ...поезд отправля##ся в... ###\n...не забывай, ты обещал верн###ся...\n(В голове звучит приглушённый знакомый голос)'
      : 'ВЕЧЕРНИЙ ВЫПУСК · 19## ГОД\nПолоса новостей о городском заводе и смене маршрутов.\nСтрочки дрожат, когда пытаешься прочитать дату.'

    const overlay = UIWidget(
      UIColumn(
        UIRow(
          pxText('1-Е ЛИЦО · РАЗВОРОТ ГАЗЕТЫ', { color: UI.paperMuted, fontSize: 12 }),
          UISpacer(),
          UIButton(pxText('X ОТЛОЖИТЬ', { color: UI.text, fontSize: 12 }))
            .style(darkBtn({ backgroundColor: '#403226', paddingVertical: 5, paddingHorizontal: 10 }))
            .named('paper-close')
            .onClick(onClose),
        ).style({ alignItems: 'center' }),
        pxText(bodyText, { color: UI.paperInk, fontSize: 14, marginTop: 12 }),
        UIButton(
          pxText(focused ? 'БУКВЫ СНОВА ПЛЫВУТ · ОТЛОЖИТЬ' : 'СФОКУСИРОВАТЬСЯ НА ТЕКСТЕ', {
            color: focused ? '#1c1208' : UI.text,
            fontSize: 13,
          }),
        )
          .style(
            focused
              ? brassBtn({ paddingVertical: 10, marginTop: 14 })
              : darkBtn({ backgroundColor: '#574330', paddingVertical: 10, marginTop: 14 }),
          )
          .named('paper-focus')
          .onClick(focused ? onClose : onFocus),
      ).style({
        ...panelStyle(UI.paper, UI.paperLight, UI.paperDark),
        paddingHorizontal: 20,
        paddingVertical: 16,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, top: 26 })

    this.setOverlay(overlay)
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
            pxText(flashOld && i === 4 ? 'СЕДИНА' : clear ? '.' : '~~~', {
              color: flashOld ? '#ffffff' : clear ? '#6e8ba3' : '#d6eaf7',
              fontSize: flashOld && i === 4 ? 13 : 15,
            }),
          )
            .style(
              btnStyle(
                flashOld ? '#3b4b5c' : clear ? '#243547' : '#7b99b0',
                clear ? '#46617a' : '#b8d4e8',
                '#131d26',
                '#344b61',
                { flex: 1, height: 44 },
              ),
            )
            .named(`fog-${i}`)
            .onClick(() => onWipe(i))
        }),
      ).style({ gap: 6 })

    const overlay = UIWidget(
      UIColumn(
        UIRow(
          pxText(`1-Е ЛИЦО · ЗЕРКАЛО (${count}/6)`, { color: UI.brass, fontSize: 12 }),
          UISpacer(),
          this.makeBackButton(onBack),
        ).style({ alignItems: 'center' }),
        pxText(
          flashOld
            ? 'На долю секунды в тумане мелькнул силуэт старика... и стекло снова затянуло.'
            : 'Нажимай по запотевшим участкам стекла, чтобы стереть туман:',
          { color: UI.text, fontSize: 14, marginTop: 6, marginBottom: 8 },
        ),
        UIColumn(makeRow(0), makeRow(3), makeRow(6)).style({ gap: 6 }),
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 14 })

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
          pxText(it.name, { color: picked ? '#1c1208' : UI.text, fontSize: 14 }),
          ...(picked ? [pxText(it.note, { color: '#472c12', fontSize: 12 })] : []),
        ).style({ alignItems: 'center', gap: 2 }),
      )
        .style(
          picked
            ? brassBtn({ paddingVertical: 8, paddingHorizontal: 14 })
            : darkBtn({ paddingVertical: 8, paddingHorizontal: 14 }),
        )
        .named(`menu-${it.id}`)
        .onClick(() => onPickDish(it.name))
    })

    const overlay = UIWidget(
      UIColumn(
        UIRow(
          pxText('1-Е ЛИЦО · МЕНЮ', { color: UI.brass, fontSize: 12 }),
          UISpacer(),
          this.makeBackButton(onBack),
        ).style({ alignItems: 'center' }),
        pxText('Нажми на блюдо, чтобы вспомнить вкус:', { color: UI.muted, fontSize: 13, marginTop: 4, marginBottom: 6 }),
        UIColumn(...rows).style({ gap: 6 }),
        ...(selectedDish
          ? [
              UIButton(pxText('ПООБЕДАТЬ И РАЗМЕШАТЬ ЧАЙ >', { color: '#1c1208', fontSize: 14 }))
                .style(brassBtn({ paddingVertical: 10, marginTop: 8 }))
                .named('menu-eat')
                .onClick(onStartTea),
            ]
          : []),
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 14 })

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
      UIButton(pxText(label, { color: nextZone === z ? '#1c1208' : UI.text, fontSize: 15 }))
        .style(
          nextZone === z
            ? brassBtn({ width: 68, height: 36 })
            : darkBtn({ width: 68, height: 36 }),
        )
        .named(`stir-${z}`)
        .onClick(() => onStirZone(z))

    let content: UINode
    if (!doneStir) {
      content = UIColumn(
        pxText(`Размешай сахар по часовой стрелке (${step}/8):`, { color: UI.text, fontSize: 14 }),
        UIColumn(
          makeZone(0, '^'),
          UIRow(makeZone(3, '<'), pxText('[ ЧАЙ ]', { color: UI.brass, fontSize: 13 }), makeZone(1, '>')).style({
            gap: 12,
            alignItems: 'center',
          }),
          makeZone(2, 'v'),
        ).style({ alignItems: 'center', gap: 6, marginTop: 8 }),
      ).style({ alignItems: 'center' })
    } else if (!glassLifted) {
      content = UIColumn(
        pxText('Голос матери: «Не торопись, ешь спокойно. Успеешь ещё нагуляться.»', {
          color: '#ffe3a3',
          fontSize: 14,
        }),
        pxText('Стакан пуст, но под дном что-то блестит...', { color: UI.muted, fontSize: 13, marginTop: 6 }),
        UIButton(pxText('^ ПОДНЯТЬ ПУСТОЙ СТАКАН', { color: '#1c1208', fontSize: 14 }))
          .style(brassBtn({ paddingVertical: 10, paddingHorizontal: 18, marginTop: 10 }))
          .named('lift-glass')
          .onClick(onLiftGlass),
      )
    } else {
      content = UIColumn(
        pxText('ЯКОРЬ ПАМЯТИ', { color: UI.brass, fontSize: 12 }),
        pxText('Под стаканом лежит маленький оловянный солдатик со сколотой краской.', {
          color: UI.text,
          fontSize: 14,
          marginTop: 4,
        }),
        UIButton(pxText('ЗАБРАТЬ СОЛДАТИКА С СОБОЙ', { color: '#1c1208', fontSize: 14 }))
          .style(brassBtn({ paddingVertical: 10, marginTop: 10 }))
          .named('take-soldier')
          .onClick(onTakeSoldier),
      )
    }

    const overlay = UIWidget(
      UIColumn(
        pxText('1-Е ЛИЦО · СТОЛИК В РЕСТОРАНЕ', { color: UI.brass, fontSize: 12, marginBottom: 6 }),
        content,
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 14 })

    this.setOverlay(overlay)
  }

  // --- СЦЕНА 3: КАССЕТНЫЙ ПЛЕЕР ---
  showCassettePlayer(progressSig: Signal<number>, statusSig: Signal<string>, onBack: () => void): void {
    const holdBtn = UIButton(pxText('<< УДЕРЖИВАТЬ ПЕРЕМОТКУ >>', { color: '#1c1208', fontSize: 14 }))
      .style(brassBtn({ paddingVertical: 13, marginTop: 12 }))
      .named('cassette-hold')

    const overlay = UIWidget(
      UIColumn(
        UIRow(
          pxText('1-Е ЛИЦО · КАССЕТНЫЙ ПЛЕЕР', { color: UI.brass, fontSize: 12 }),
          UISpacer(),
          this.makeBackButton(onBack),
        ).style({ alignItems: 'center' }),
        pxText('Зажми и держи перемотку, пока шум не станет чистой мелодией:', {
          color: UI.text,
          fontSize: 14,
          marginTop: 6,
        }),
        pxText(() => statusSig.value, { color: '#ff9ec2', fontSize: 13, marginTop: 8 }),
        pxText(
          () => {
            const pct = Math.round(progressSig.value * 100)
            const filled = Math.round(progressSig.value * 12)
            return `[${'#'.repeat(filled)}${'.'.repeat(12 - filled)}] ${pct}%`
          },
          { color: UI.brass, fontSize: 14, marginTop: 4 },
        ),
        holdBtn,
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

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
      const hint = ok ? '[ OK ] ЧИСТО' : pegs[i] < targets[i] ? 'Ниже (подтяни +)' : 'Выше (ослабь -)'
      return UIRow(
        UIColumn(
          pxText(names[i], { color: UI.text, fontSize: 13 }),
          pxText(hint, { color: ok ? UI.okLight : UI.muted, fontSize: 12 }),
        ).style({ flex: 1 }),
        UIButton(pxText('-', { color: UI.text, fontSize: 17 }))
          .style(darkBtn({ width: 42, height: 34 }))
          .named(`peg-${i}-down`)
          .onClick(() => onAdjust(i, -1)),
        UIButton(pxText('+', { color: UI.text, fontSize: 17 }))
          .style(darkBtn({ width: 42, height: 34 }))
          .named(`peg-${i}-up`)
          .onClick(() => onAdjust(i, 1)),
      ).style({
        ...panelStyle('#21191d', '#47363c', UI.borderDark),
        gap: 8,
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 10,
      })
    })

    const overlay = UIWidget(
      UIColumn(
        UIRow(
          pxText('1-Е ЛИЦО · ГИТАРА', { color: UI.brass, fontSize: 12 }),
          UISpacer(),
          this.makeBackButton(onBack),
        ).style({ alignItems: 'center' }),
        pxText('Подкрути 3 колка, пока каждая струна не зазвучит чисто:', {
          color: UI.text,
          fontSize: 13,
          marginTop: 4,
          marginBottom: 6,
        }),
        UIColumn(...rows).style({ gap: 6 }),
        ...(allTuned
          ? [
              UIButton(pxText('СЫГРАТЬ АККОРД ПАМЯТИ', { color: '#0f2416', fontSize: 14 }))
                .style(okBtn({ paddingVertical: 10, marginTop: 8 }))
                .named('guitar-done')
                .onClick(onDone),
            ]
          : []),
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 12 })

    this.setOverlay(overlay)
  }

  // --- СЦЕНА 3: ПОРВАННОЕ ФОТО ДРУЗЕЙ ---
  showPhotoPuzzle(placed: boolean[], onPlace: (idx: number) => void, onDone: () => void, onBack: () => void): void {
    const allDone = placed.every(Boolean)
    const labels = ['Двор и скамейка', 'Чья-то рука на плече', 'Гитара у стены', 'Подпись «Лето 89»']

    const pieces = labels.map((label, i) =>
      UIButton(
        pxText(placed[i] ? `[ OK ] ${label}` : `+ ПОЛОЖИТЬ: ${label}`, {
          color: placed[i] ? UI.paperInk : UI.text,
          fontSize: 13,
        }),
      )
        .style(
          placed[i]
            ? btnStyle(UI.paper, UI.paperLight, UI.paperDark, UI.paper, { paddingVertical: 8, paddingHorizontal: 12 })
            : darkBtn({ paddingVertical: 8, paddingHorizontal: 12 }),
        )
        .named(`photo-${i}`)
        .onClick(() => onPlace(i)),
    )

    const overlay = UIWidget(
      UIColumn(
        UIRow(
          pxText('1-Е ЛИЦО · ПОРВАННОЕ ФОТО', { color: UI.brass, fontSize: 12 }),
          UISpacer(),
          this.makeBackButton(onBack),
        ).style({ alignItems: 'center' }),
        pxText(
          allDone
            ? 'Снимок сложен целиком... но лица друзей на нём полностью стёрты временем.'
            : 'Собери 4 фрагмента фотографии в центр стола:',
          { color: UI.text, fontSize: 13, marginTop: 6, marginBottom: 8 },
        ),
        UIColumn(...pieces).style({ gap: 6 }),
        ...(allDone
          ? [
              UIButton(pxText('ПОЛОЖИТЬ СНИМОК НА СТОЛ', { color: '#1c1208', fontSize: 14 }))
                .style(brassBtn({ paddingVertical: 10, marginTop: 8 }))
                .named('photo-done')
                .onClick(onDone),
            ]
          : []),
      ).style({
        ...panelStyle(UI.card, UI.brass, UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 12 })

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
      return `${'#'.repeat(n)}${'.'.repeat(10 - n)}`
    }

    const overlay = UIWidget(
      UIColumn(
        pxText('1-Е ЛИЦО · ПАРОВАЯ ПАНЕЛЬ ЗАВОДА', { color: UI.dangerLight, fontSize: 12 }),
        pxText(() => `СИЛЫ:     [${bar(sigs.stamina.value)}] ${Math.round(sigs.stamina.value * 100)}%`, {
          color: UI.brass,
          fontSize: 13,
          marginTop: 4,
        }),
        pxText(() => `ДАВЛЕНИЕ: [${bar(sigs.pressure.value)}]  ПАР: [${bar(sigs.steam.value)}]`, {
          color: UI.text,
          fontSize: 12,
          marginTop: 2,
        }),
        pxText(() => sigs.hint.value, { color: UI.muted, fontSize: 13, marginTop: 6, marginBottom: 8 }),
        UIRow(
          UIButton(
            UIColumn(
              pxText('[O] ВЕНТИЛЬ', { color: UI.text, fontSize: 13 }),
              pxText('Крутить', { color: UI.muted, fontSize: 11 }),
            ).style({ alignItems: 'center' }),
          )
            .style(
              btnStyle('#3d2323', '#804d4d', '#170c0c', '#5c3131', {
                flex: 1,
                paddingVertical: 13,
              }),
            )
            .named('fac-valve')
            .onClick(onValve),
          UIButton(
            UIColumn(
              pxText('[v] РЫЧАГ', { color: '#1c1208', fontSize: 13 }),
              pxText('Сброс пара', { color: '#3b260b', fontSize: 11 }),
            ).style({ alignItems: 'center' }),
          )
            .style(brassBtn({ flex: 1, paddingVertical: 13 }))
            .named('fac-lever')
            .onClick(onLever),
          UIButton(
            UIColumn(
              pxText('[!] ПРЕСС', { color: UI.text, fontSize: 13 }),
              pxText(() => sigs.pressTarget.value, { color: '#ffc2c2', fontSize: 11 }),
            ).style({ alignItems: 'center' }),
          )
            .style(dangerBtn({ flex: 1, paddingVertical: 13 }))
            .named('fac-press')
            .onClick(onPress),
        ).style({ gap: 8 }),
      ).style({
        ...panelStyle('#141418f5', '#6b3636', '#09090b'),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 14 })

    this.setOverlay(overlay)
  }

  // --- СЦЕНА 5: ПРОБИТИЕ БИЛЕТА «ДОМОЙ» ---
  showTicketPunch(punched: boolean, onSwipeUp: () => void, onContinue: () => void): void {
    const overlay = UIWidget(
      UIColumn(
        pxText('1-Е ЛИЦО · БИЛЕТ', { color: '#9cd0ed', fontSize: 12 }),
        UIColumn(
          pxText(punched ? '[ OK ] ПРОБИТО КОМПОСТЕРОМ · ЩЕЛК!' : 'БИЛЕТ · CLACK-CLACK', {
            color: punched ? '#245e40' : UI.paperMuted,
            fontSize: 12,
          }),
          pxText('ДОМОЙ', { color: UI.paperInk, fontSize: 26, marginTop: 4 }),
          pxText('КОНЕЧНАЯ СТАНЦИЯ', { color: UI.paperMuted, fontSize: 12, marginTop: 2 }),
        ).style({
          ...panelStyle(UI.paper, UI.paperLight, UI.paperDark),
          padding: 16,
          marginTop: 8,
          alignItems: 'center',
        }),
        UIButton(
          pxText(punched ? 'СЛУШАТЬ ПРОВОДНИЦУ >' : '^ ПРОТЯНУТЬ БИЛЕТ', {
            color: '#1c1208',
            fontSize: 14,
          }),
        )
          .style(brassBtn({ paddingVertical: 11, marginTop: 10 }))
          .named('punch-ticket')
          .onClick(punched ? onContinue : onSwipeUp),
      ).style({
        ...panelStyle(UI.card, '#9cd0ed', UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

    this.setOverlay(overlay)
  }

  // --- СЦЕНА 6: ГЛАВНЫЙ РЫЧАГ ТОРМОЗА ---
  showBrakeLever(stage: number, onPullDown: () => void): void {
    const labels = [
      'ПОТЯНУТЬ РЫЧАГ ВНИЗ [ v ]',
      'ПОТЯНУТЬ НИЖЕ... СТУК ЗАМЕДЛЯЕТСЯ [ v ]',
      'ЕЩЕ НЕМНОГО... ПОЕЗД ПОЧТИ ЗАМЕР [ v ]',
      'ОСТАНОВИТЬ СОСТАВ [ v ]',
    ]
    const bar = '#'.repeat(stage * 3) + '.'.repeat((4 - stage) * 3)

    const overlay = UIWidget(
      UIColumn(
        pxText('1-Е ЛИЦО · КАБИНА МАШИНИСТА', { color: '#9cd0ed', fontSize: 12 }),
        pxText(`ТОРМОЗ: [${bar}]`, { color: UI.text, fontSize: 15, marginTop: 6 }),
        pxText('За огромным стеклом — только тёплый белый свет.', { color: UI.muted, fontSize: 13, marginTop: 4 }),
        UIButton(pxText(labels[Math.min(stage, 3)], { color: '#ffffff', fontSize: 14 }))
          .style(dangerBtn({ paddingVertical: 13, marginTop: 12 }))
          .named('brake-pull')
          .onClick(onPullDown),
      ).style({
        ...panelStyle(UI.card, '#9cd0ed', UI.borderDark),
        paddingHorizontal: 18,
        paddingVertical: 14,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, bottom: 16 })

    this.setOverlay(overlay)
  }

  // --- ПРОСМОТР КАРМАНА / БИЛЕТА ---
  showPocketModal(ticketTitle: string, notes: string[], hasSoldier: boolean, onClose: () => void): void {
    const noteNodes =
      notes.length > 0
        ? notes.map((n) => pxText(`- ${n}`, { color: UI.paperInk, fontSize: 13 }))
        : [pxText('Чернила стёрты. Видно только «...ЕЧНАЯ».', { color: UI.paperMuted, fontSize: 13 })]

    const overlay = UIWidget(
      UIColumn(
        pxText(`БИЛЕТ · ${ticketTitle}`, { color: UI.paperInk, fontSize: 16 }),
        ...(hasSoldier
          ? [pxText('[*] В КАРМАНЕ: ОЛОВЯННЫЙ СОЛДАТИК', { color: '#5c3a14', fontSize: 13, marginTop: 4 })]
          : []),
        UIColumn(...noteNodes).style({ gap: 4, marginTop: 8 }),
        UIButton(pxText('УБРАТЬ В КАРМАН', { color: UI.text, fontSize: 13 }))
          .style(darkBtn({ backgroundColor: '#3b2b1d', paddingVertical: 10, marginTop: 12 }))
          .named('close-pocket')
          .onClick(onClose),
      ).style({
        ...panelStyle(UI.paper, UI.paperLight, UI.paperDark),
        paddingHorizontal: 20,
        paddingVertical: 16,
      }),
    ).style({ left: MODAL_X, right: MODAL_X, top: 22 })

    this.setOverlay(overlay)
  }

  // --- ФИНАЛ: БЕЛЫЙ СВЕТ И ТИТРЫ ---
  showWhiteFade(): void {
    const white = UIWidget(
      UIColumn(
        pxText('...', { color: '#9ab0bf', fontSize: 28 }),
      ).style({ flex: 1, alignItems: 'center', justifyContent: 'center' }),
    ).style({ top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#ffffff' })
    this.setOverlay(white)
  }

  showCredits(summaryLines: string[], onReplay: () => void): void {
    const ticketCard = UIColumn(
      pxText('[ OK ] ПРОБИТЫЙ БИЛЕТ · ДОМОЙ', { color: UI.paperMuted, fontSize: 11 }),
      ...summaryLines.map((l) => pxText(`- ${l}`, { color: UI.paperInk, fontSize: 12 })),
    ).style({
      ...panelStyle(UI.paper, UI.paperLight, UI.paperDark),
      flex: 1,
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 4,
    })

    const teamCard = UIColumn(
      pxText('РАЗРАБОТЧИКИ', { color: UI.brass, fontSize: 11 }),
      ...DEVELOPERS.map((dev) => pxText(dev, { color: UI.text, fontSize: 13 })),
    ).style({
      ...panelStyle(UI.card, UI.brass, UI.borderDark),
      flex: 1,
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 6,
      justifyContent: 'center',
    })

    const screen = UIWidget(
      UIColumn(
        pxText('CLACK-CLACK', { color: '#1f2833', fontSize: 24 }),
        pxText('THE LONG WAY HOME', { color: '#647587', fontSize: 12, marginTop: 2 }),
        UIRow(ticketCard, teamCard).style({ gap: 12, marginTop: 12, width: '100%' }),
        pxText('Конечная. Спасибо, что прошёл этот путь.', { color: '#475766', fontSize: 13, marginTop: 10 }),
        UIButton(pxText('СЕСТЬ В ПОЕЗД СНОВА', { color: '#1c1208', fontSize: 14 }))
          .style(brassBtn({ paddingVertical: 10, paddingHorizontal: 24, marginTop: 10 }))
          .named('replay')
          .onClick(onReplay),
      ).style({
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: MODAL_X,
        paddingVertical: 12,
      }),
    ).style({ top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#f5fbff' })

    this.setOverlay(screen)
  }
}