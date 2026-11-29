import { PLAYER } from './config'
import { Controls } from './controls'
import { Hud, type FactorySignals } from './hud'
import { Player, PlayerView, evt } from './player'
import { SCENES, type CarId, type HotspotDef } from './story/scenes'
import { TrainWorld } from './trainWorld'

export class GameMode extends System<'game', Scene2D> {
    static after = [PlayerView, TrainWorld]
    static before = [Hud]

    player!: Player
    private view!: PlayerView
    private controls!: Controls
    private world!: TrainWorld
    private hud!: Hud

    private currentCar: CarId = 'coupe'
    private nearest: HotspotDef | null = null

    // Прогресс сюжета
    private hasTicket = false
    private ticketLeftOpen = false
    private ticketRightOpen = false
    private teaGripped = false
    private mirrorWiped = [false, false, false, false, false, false, false, false, false]
    private coupeDoorUnlocked = false
    private diningUnlocked = false

    private chosenDish: string | null = null
    private stirStep = 0
    private glassLifted = false
    private hasSoldier = false

    private cassetteDone = false
    private guitarDone = false
    private photoDone = false
    private guitarPegs: [number, number, number] = [1, 4, 0]
    private readonly guitarTargets: [number, number, number] = [3, 2, 3]
    private photoPlaced = [false, false, false, false]

    private factoryDone = false
    private vestibuleAware = false
    private ticketPunched = false
    private cabTalkDone = false
    private brakeStage = 0

    private regretChoice = ''
    private anotherTrainChoice = ''
    private ticketNotes: string[] = []

    // Активные live-мини-игры
    private cassetteActive = false
    private cassetteProgress = signal(0)
    private cassetteStatus = signal('Ш-ш-ш… кррр… (удерживай кнопку)')

    private factoryActive = false
    private factoryElapsed = 0
    private factoryIdleTime = 0
    private factoryPressHits = 0
    private factorySigs: FactorySignals = {
        pressure: signal(0.25),
        steam: signal(0.2),
        stamina: signal(1),
        hint: signal('Держи темп: крути вентиль, сбрасывай пар, жми пресс!'),
        pressTarget: signal('Жми быстрее!'),
    }

    onAttach(): void {
        this.controls = this.scene.get(Controls)!
        this.world = this.scene.get(TrainWorld)!
        this.hud = this.scene.get(Hud)!
    }

    setup(): void {
        const heroRig = new Node2D()
        const built = heroRig
            .aspect(Player, { scene: this.scene })
            .aspect(PlayerView, { scene: this.scene })
        this.scene.add(built)

        this.player = built.player
        this.view = built.playerView

        this.controls.bindPad(this.hud.getPadButtons())
        this.hud.bindCallbacks(
            () => this.controls.requestInteract(),
            () => this.openPocket(),
        )

        this.player.on('interact', () => this.tryInteractNearest())
        this.player.on('tapSpot', (worldX) => this.onTapWorld(worldX))
        this.player.on('arrivedAtAuto', (id) => this.interactById(id))

        this.loadCar('coupe')
    }

    start(): void {
        this.scene.open()
        evt('scene_started', this.currentCar)
        this.controls.blocked = true
        this.hud.showDialog({
            badge: 'ПРОБУЖДЕНИЕ',
            speaker: '…',
            text: 'Я просыпаюсь в пустом купе. За окном тянется холодный сумрак, мерно стучат колёса. На столике что-то лежит.',
            nextLabel: 'Встать с полки',
            onNext: () => this.exitFirstPerson(),
        })
    }

    update(dt: number): void {
        // 1. Live-обновление кассетного плеера (Сцена 3)
        if (this.cassetteActive) {
            if (this.hud.isHoldPressed()) {
                this.cassetteProgress.value = Math.min(1, this.cassetteProgress.value + dt * 0.48)
                const p = this.cassetteProgress.value
                if (p < 0.4) this.cassetteStatus.value = 'Ш-ш-ш… искажённый голос сквозь помехи…'
                else if (p < 0.85) this.cassetteStatus.value = '♪ …знакомый аккорд пробивается сквозь шум…'
                else this.cassetteStatus.value = '♪ Чистая мелодия! На стекле проступили инициалы…'

                if (p >= 1) {
                    this.cassetteActive = false
                    this.cassetteDone = true
                    this.addNote('Юность: мелодия на кассете и инициалы на запотевшем окне.')
                    evt('memory', 'cassette')
                    this.hud.showDialog({
                        badge: '1-Е ЛИЦО · ПЕРВАЯ ЛЮБОВЬ',
                        speaker: 'Окно плацкарта',
                        text: 'Шум сменяется чистой тёплой мелодией. На запотевшем стекле рядом медленно проступают инициалы, выведенные пальцем.',
                        nextLabel: 'Отойти',
                        onNext: () => this.exitFirstPerson(),
                    })
                }
            }
            return
        }

        // 2. Live-обновление паровой панели завода (Сцена 4)
        if (this.factoryActive) {
            this.factoryElapsed += dt
            this.factoryIdleTime += dt
            const pace = 1 + this.factoryElapsed * 0.22

            this.factorySigs.pressure.value = Math.min(1, this.factorySigs.pressure.value + dt * 0.14 * pace)
            this.factorySigs.steam.value = Math.min(1, this.factorySigs.steam.value + dt * 0.16 * pace)
            this.factorySigs.stamina.value = Math.max(0, this.factorySigs.stamina.value - dt * (0.045 * pace))

            if (this.factoryElapsed > 5 && this.factoryElapsed < 5.3) {
                this.player.triggerOldGlitch(0.45)
            }

            if (this.factoryElapsed > 7) {
                this.factorySigs.hint.value = 'Темп невыносим… А если просто убрать руки с панели?'
            } else if (this.factoryElapsed > 3.5) {
                this.factorySigs.hint.value = 'Быстрее! Давление растёт — за всем не успеть…'
            }

            // Выход: игрок убрал пальцы на 3.2 секунды ИЛИ полоска сил упала до нуля
            if (this.factoryIdleTime >= 3.2 || this.factorySigs.stamina.value <= 0) {
                this.finishFactoryPanel()
            }
            return
        }

        // 3. Поиск ближайшей интерактивной точки в 3-м лице
        if (this.controls.blocked) return
        const def = SCENES[this.currentCar]
        const px = this.player.node.x
        let best: HotspotDef | null = null
        let bestDist = Infinity

        for (const h of def.hotspots) {
            const r = h.radius ?? PLAYER.interactRadius
            const d = Math.abs(h.x - px)
            if (d <= r && d < bestDist) {
                best = h
                bestDist = d
            }
        }

        this.nearest = best
        if (best) {
            this.hud.setNearby(best.label)
            this.world.setBeacon(best.x, 16)
        } else {
            this.hud.setNearby('')
            this.world.setBeacon(null)
        }
    }

    private loadCar(carId: CarId): void {
        this.currentCar = carId
        const def = this.world.loadScene(carId, carId === 'corridor' ? this.diningUnlocked : this.ticketPunched)
        this.hud.setSceneHeader(def.chapter, def.title, def.subtitle)
        this.player.place(def.spawnX, def.walkMinX, def.walkMaxX, 'E')
        this.view.clearFocus()
        this.view.shakeIntensity = carId === 'factory' && !this.factoryDone ? 0.35 : 0
        this.view.snapToPlayer()
        evt('car', carId)
    }

    private enterFirstPerson(focusX: number, focusY = 4): void {
        this.controls.blocked = true
        this.controls.clearPending()
        this.player.stopWalk()
        this.world.setBeacon(null)
        this.view.setFirstPersonFocus(focusX, focusY)
    }

    private exitFirstPerson(): void {
        this.cassetteActive = false
        this.factoryActive = false
        this.hud.clearOverlay()
        this.view.clearFocus()
        this.controls.blocked = false
        this.controls.clearPending()
    }

    private onTapWorld(worldX: number): void {
        const def = SCENES[this.currentCar]
        let tapped: HotspotDef | null = null
        let bestD = Infinity

        for (const h of def.hotspots) {
            const d = Math.abs(h.x - worldX)
            if (d <= 16 && d < bestD) {
                bestD = d
                tapped = h
            }
        }

        if (tapped) {
            const dist = Math.abs(tapped.x - this.player.node.x)
            if (dist <= (tapped.radius ?? PLAYER.interactRadius)) {
                this.interactById(tapped.id)
            } else {
                this.player.walkTo(tapped.x, tapped.id)
            }
        } else {
            this.player.walkTo(worldX, null)
        }
    }

    private tryInteractNearest(): void {
        if (!this.nearest) {
            toast('Подойди ближе к предмету или нажми на него')
            return
        }
        this.interactById(this.nearest.id)
    }

    private addNote(note: string): void {
        if (!this.ticketNotes.includes(note)) this.ticketNotes.push(note)
    }

    private openPocket(): void {
        if (!this.hasTicket) {
            toast('В карманах пусто. Проверь мятый билет на столике.')
            return
        }
        this.controls.blocked = true
        const title = this.ticketPunched ? 'ДОМОЙ (ПРОБИТ)' : this.vestibuleAware ? 'ДОМОЙ' : '«...ЕЧНАЯ»'
        this.hud.showPocketModal(title, this.ticketNotes, this.hasSoldier, () => this.exitFirstPerson())
    }

    private interactById(id: string): void {
        const def = SCENES[this.currentCar]
        const hs = def.hotspots.find((h) => h.id === id)
        const fx = hs ? hs.x : this.player.node.x
        const fy = hs?.focusY ?? 4
        evt('interact', id)

        // ==================== СЦЕНА 1: КУПЕ ====================
        if (id === 'ticket') {
            this.enterFirstPerson(fx, fy)
            this.openTicketUnfold()
            return
        }

        if (id === 'tea') {
            this.enterFirstPerson(fx, fy)
            this.openTeaView()
            return
        }

        if (id === 'newspaper') {
            this.enterFirstPerson(fx, fy)
            this.openNewspaperView(false)
            return
        }

        if (id === 'mirror') {
            if (this.coupeDoorUnlocked) {
                this.enterFirstPerson(fx, fy)
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · ДВЕРЬ КУПЕ',
                    speaker: 'Зеркало на двери',
                    text: 'Стекло снова в тумане, но замок открыт. Выйти в коридор?',
                    choices: [
                        {
                            id: 'go-corridor',
                            label: 'Выйти в коридор',
                            onPick: () => {
                                this.exitFirstPerson()
                                this.loadCar('corridor')
                            },
                        },
                        { id: 'stay', label: 'Остаться в купе', onPick: () => this.exitFirstPerson() },
                    ],
                })
                return
            }
            this.enterFirstPerson(fx, fy)
            this.openMirrorView(false)
            return
        }

        // ==================== СЦЕНА 1: КОРИДОР ====================
        if (id === 'closed_coupe') {
            this.enterFirstPerson(fx, fy)
            this.hud.showDialog({
                speaker: 'Закрытое купе',
                text: 'Ручка не поддаётся. Все остальные купе заперты.',
                onNext: () => this.exitFirstPerson(),
                onBack: () => this.exitFirstPerson(),
            })
            return
        }

        if (id === 'conductor_1') {
            this.enterFirstPerson(fx + 6, 4)
            if (this.diningUnlocked) {
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · ПРОВОДНИЦА',
                    speaker: 'Проводница',
                    text: 'Проходите. Ваш столик уже накрыт.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.runConductorScene1('Добрый вечер. Вы уже проснулись. Хотите пообедать?')
            return
        }

        if (id === 'to_dining') {
            if (!this.diningUnlocked) {
                this.enterFirstPerson(fx, fy)
                this.hud.showDialog({
                    speaker: 'Переход закрыт',
                    text: 'Проводница спокойно преграждает дорогу. Нужно поговорить с ней.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.loadCar('dining')
            return
        }

        // ==================== СЦЕНА 2: ВАГОН-РЕСТОРАН ====================
        if (id === 'dining_table') {
            this.enterFirstPerson(fx, fy)
            if (this.hasSoldier) {
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · СТОЛИК',
                    speaker: 'Воспоминание',
                    text: 'На столе остался пустой стакан. Оловянный солдатик теперь греет ладонь в кармане. Можно идти дальше.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.openMenuView()
            return
        }

        if (id === 'to_platzkart') {
            if (!this.hasSoldier) {
                this.enterFirstPerson(fx, fy)
                this.hud.showDialog({
                    speaker: 'Вагон-ресторан',
                    text: 'Мой столик уже накрыт. Хочется сначала заглянуть в меню.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.loadCar('platzkart')
            return
        }

        // ==================== СЦЕНА 3: ПЛАЦКАРТ ====================
        if (id === 'cassette') {
            this.enterFirstPerson(fx, fy)
            if (this.cassetteDone) {
                this.hud.showDialog({
                    speaker: 'Кассетный плеер',
                    text: 'Тихая мелодия и инициалы на окне. Это воспоминание уже со мной.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.cassetteProgress.value = 0
            this.cassetteStatus.value = 'Ш-ш-ш… кррр… (зажми и держи)'
            this.cassetteActive = true
            this.hud.showCassettePlayer(this.cassetteProgress, this.cassetteStatus, () => this.exitFirstPerson())
            return
        }

        if (id === 'guitar') {
            this.enterFirstPerson(fx, fy)
            if (this.guitarDone) {
                this.hud.showDialog({
                    speaker: 'Гитара',
                    text: 'Струны настроены чисто. Пальцы сами помнят аккорды юности.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.openGuitarView()
            return
        }

        if (id === 'photo') {
            this.enterFirstPerson(fx, fy)
            if (this.photoDone) {
                this.hud.showDialog({
                    speaker: 'Порванное фото',
                    text: 'Фрагменты сложены вместе. Лица друзей стёрты временем, но смех всё ещё помнится.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.openPhotoView()
            return
        }

        if (id === 'to_factory') {
            const left = (this.cassetteDone ? 0 : 1) + (this.guitarDone ? 0 : 1) + (this.photoDone ? 0 : 1)
            if (left > 0) {
                this.enterFirstPerson(fx, fy)
                this.hud.showDialog({
                    speaker: 'Дверь в следующий вагон',
                    text: `Ещё не все отсеки юности осмотрены (осталось воспоминаний: ${left}).`,
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.loadCar('factory')
            return
        }

        // ==================== СЦЕНА 4: ТЕХНИЧЕСКИЙ ВАГОН ====================
        if (id === 'steam_panel') {
            this.enterFirstPerson(fx, fy)
            if (this.factoryDone) {
                this.hud.showDialog({
                    speaker: 'Паровая панель',
                    text: 'Машина затихла. Пар рассеивается. Смена окончена.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.startFactoryPanel()
            return
        }

        if (id === 'to_vestibule') {
            if (!this.factoryDone) {
                this.enterFirstPerson(fx, fy)
                this.hud.showDialog({
                    speaker: 'Гул машин',
                    text: 'Паровая панель ревёт посреди вагона. Пройти мимо невозможно.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.loadCar('vestibule')
            this.runVestibuleAwareness()
            return
        }

        // ==================== СЦЕНА 5: ТАМБУР ====================
        if (id === 'clean_mirror') {
            this.enterFirstPerson(fx, fy)
            this.hud.showDialog({
                badge: '1-Е ЛИЦО · ЧИСТОЕ ЗЕРКАЛО',
                speaker: 'Отражение',
                text: 'На меня смотрит уставший седой старик. Больше никакого тумана. Это действительно я.',
                onNext: () => this.exitFirstPerson(),
            })
            return
        }

        if (id === 'conductor_5') {
            this.enterFirstPerson(fx + 6, 4)
            if (this.ticketPunched) {
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · ПРОВОДНИЦА',
                    speaker: 'Проводница',
                    text: 'Тот, кто вёл этот поезд с самого начала. Проходите.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.runConductorScene5()
            return
        }

        if (id === 'to_cab') {
            if (!this.ticketPunched) {
                this.enterFirstPerson(fx, fy)
                this.hud.showDialog({
                    speaker: 'Дверь в кабину',
                    text: 'Проводница ждёт мой билет у двери.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.loadCar('cab')
            return
        }

        // ==================== СЦЕНА 6: КАБИНА МАШИНИСТА ====================
        if (id === 'young_self') {
            this.enterFirstPerson(fx + 6, 4)
            if (this.cabTalkDone) {
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · КАБИНА',
                    speaker: 'Молодой ГГ',
                    text: 'Ну всё. Приехали. Потяни главный рычаг тормоза — остановишь сам?',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.runCabDialogue()
            return
        }

        if (id === 'brake_lever') {
            this.enterFirstPerson(fx, fy)
            if (!this.cabTalkDone) {
                this.hud.showDialog({
                    speaker: 'Пульт управления',
                    text: 'У пульта стоит кто-то очень знакомый. Сначала нужно поговорить с ним.',
                    onNext: () => this.exitFirstPerson(),
                })
                return
            }
            this.openBrakeView()
        }
    }

    // ==================== МИНИ-ИГРЫ И СЦЕНЫ 1-ГО ЛИЦА ====================

    private openTicketUnfold(): void {
        this.hud.showTicketUnfold(
            this.ticketLeftOpen,
            this.ticketRightOpen,
            () => {
                this.ticketLeftOpen = true
                this.openTicketUnfold()
            },
            () => {
                this.ticketRightOpen = true
                this.openTicketUnfold()
            },
            () => {
                this.hasTicket = true
                this.hud.setPocket(true, this.hasSoldier)
                this.addNote('Купе: мятый билет с обрывком «...ЕЧНАЯ».')
                evt('ticket_unfolded')
                this.exitFirstPerson()
            },
            () => this.exitFirstPerson(),
        )
    }

    private openTeaView(): void {
        this.hud.showTeaCloseUp(
            this.teaGripped,
            () => {
                this.teaGripped = true
                this.addNote('Купе: горячий чай и звон ложечки.')
                this.openTeaView()
            },
            () => this.exitFirstPerson(),
            () => this.exitFirstPerson(),
        )
    }

    private openNewspaperView(focused: boolean): void {
        this.hud.showNewspaper(
            focused,
            () => this.openNewspaperView(true),
            () => this.exitFirstPerson(),
        )
    }

    private openMirrorView(flashOld: boolean): void {
        this.hud.showFogMirror(
            this.mirrorWiped,
            flashOld,
            (idx) => {
                if (this.mirrorWiped[idx]) return
                this.mirrorWiped[idx] = true
                const cleared = this.mirrorWiped.filter(Boolean).length
                if (cleared >= 6) {
                    this.coupeDoorUnlocked = true
                    this.player.triggerOldGlitch(0.6)
                    this.openMirrorView(true)
                    setTimeout(() => {
                        this.hud.showDialog({
                            badge: '1-Е ЛИЦО · ЗЕРКАЛО',
                            speaker: 'Зеркало на двери',
                            text: 'На долю секунды в тумане проступил силуэт старика — и тут же исчез. Внутри двери тихо щёлкнул замок.',
                            choices: [
                                {
                                    id: 'exit-coupe',
                                    label: 'Выйти в коридор',
                                    onPick: () => {
                                        this.exitFirstPerson()
                                        this.loadCar('corridor')
                                    },
                                },
                                { id: 'stay', label: 'Оглядеться ещё', onPick: () => this.exitFirstPerson() },
                            ],
                        })
                    }, 900)
                    return
                }
                this.openMirrorView(false)
            },
            () => this.exitFirstPerson(),
        )
    }

    // Точный диалог Сцены 1 с Проводницей
    private runConductorScene1(conductorLine: string): void {
        this.hud.showDialog({
            badge: '1-Е ЛИЦО · ВИД СНИЗУ ВВЕРХ',
            speaker: 'Проводница',
            text: conductorLine,
            choices: [
                {
                    id: 'give-ticket',
                    label: 'Протянуть билет',
                    onPick: () => {
                        this.hud.showDialog({
                            badge: 'ПАУЗА 2 СЕК · ОНА НЕ СМОТРИТ НА РУКУ',
                            speaker: 'ГГ',
                            text: 'Вот, я нашёл это в купе... тут ничего не разобрать.',
                            nextLabel: '…',
                            onNext: () => {
                                setTimeout(() => {
                                    this.runConductorScene1('Вы не ответили. Хотите пообедать?')
                                }, 400)
                            },
                        })
                    },
                },
                {
                    id: 'ask-what',
                    label: 'Спросить, что происходит',
                    onPick: () => {
                        this.hud.showDialog({
                            badge: '1-Е ЛИЦО · КОРИДОР',
                            speaker: 'ГГ',
                            text: 'Подождите, какой обед? Где я вообще? Куда идёт этот поезд?',
                            nextLabel: 'Слушать ответ',
                            onNext: () => this.runConductorScene1('(чуть наклоняет голову) Всё идёт по расписанию. Так вы хотите пообедать?'),
                        })
                    },
                },
                {
                    id: 'say-yes',
                    label: 'Ответить «Да»',
                    onPick: () => {
                        this.hud.showDialog({
                            badge: '1-Е ЛИЦО · КОРИДОР',
                            speaker: 'ГГ',
                            text: '...Да. Пожалуй, я правда голоден.',
                            nextLabel: 'Дальше',
                            onNext: () => {
                                this.diningUnlocked = true
                                this.world.moveConductorAside()
                                evt('dining_unlocked')
                                this.hud.showDialog({
                                    badge: 'ПРОВОДНИЦА ОТСТУПАЕТ В СТОРОНУ',
                                    speaker: 'Проводница',
                                    text: '(уголки губ чуть приподнимаются) Проходите. Ваш столик уже накрыт.',
                                    nextLabel: 'Идти к вагону-ресторану',
                                    onNext: () => this.exitFirstPerson(),
                                })
                            },
                        })
                    },
                },
            ],
            onBack: () => this.exitFirstPerson(),
        })
    }

    private openMenuView(): void {
        this.hud.showDiningMenu(
            this.chosenDish,
            (dish) => {
                this.chosenDish = dish
                this.openMenuView()
            },
            () => this.openStirView(),
            () => this.exitFirstPerson(),
        )
    }

    private openStirView(): void {
        this.hud.showDiningStir(
            this.stirStep,
            this.glassLifted,
            (zone) => {
                if (zone === this.stirStep % 4) {
                    this.stirStep++
                    this.openStirView()
                }
            },
            () => {
                this.glassLifted = true
                this.openStirView()
            },
            () => {
                this.hasSoldier = true
                this.hud.setPocket(this.hasTicket, true)
                this.addNote(`Детство: ${this.chosenDish ?? 'обед'} и оловянный солдатик.`)
                evt('soldier_taken')
                this.exitFirstPerson()
            },
        )
    }

    private openGuitarView(): void {
        this.hud.showGuitarTuner(
            this.guitarPegs,
            this.guitarTargets,
            (idx, delta) => {
                this.guitarPegs[idx] = Math.max(0, Math.min(5, this.guitarPegs[idx] + delta))
                this.openGuitarView()
            },
            () => {
                this.guitarDone = true
                this.addNote('Юность: чисто настроенная гитара.')
                evt('memory', 'guitar')
                this.exitFirstPerson()
            },
            () => this.exitFirstPerson(),
        )
    }

    private openPhotoView(): void {
        this.hud.showPhotoPuzzle(
            this.photoPlaced,
            (idx) => {
                this.photoPlaced[idx] = true
                this.openPhotoView()
            },
            () => {
                this.photoDone = true
                this.addNote('Юность: сложенный снимок друзей со стёртыми лицами.')
                evt('memory', 'photo')
                this.exitFirstPerson()
            },
            () => this.exitFirstPerson(),
        )
    }

    private startFactoryPanel(): void {
        this.factoryActive = true
        this.factoryElapsed = 0
        this.factoryIdleTime = 0
        this.factoryPressHits = 0
        this.factorySigs.pressure.value = 0.3
        this.factorySigs.steam.value = 0.25
        this.factorySigs.stamina.value = 1
        this.factorySigs.hint.value = 'Три зоны одновременно: вентиль, сброс пара, пресс!'
        this.view.shakeIntensity = 0.85

        this.hud.showFactoryPanel(
            this.factorySigs,
            () => {
                this.factoryIdleTime = 0
                this.factorySigs.pressure.value = Math.max(0, this.factorySigs.pressure.value - 0.18)
                this.factorySigs.stamina.value = Math.max(0, this.factorySigs.stamina.value - 0.03)
            },
            () => {
                this.factoryIdleTime = 0
                this.factorySigs.steam.value = Math.max(0, this.factorySigs.steam.value - 0.24)
                this.factorySigs.stamina.value = Math.max(0, this.factorySigs.stamina.value - 0.03)
            },
            () => {
                this.factoryIdleTime = 0
                this.factoryPressHits++
                this.factorySigs.pressTarget.value = `Ударов: ${this.factoryPressHits}`
                this.factorySigs.stamina.value = Math.max(0, this.factorySigs.stamina.value - 0.035)
            },
        )
    }

    private finishFactoryPanel(): void {
        this.factoryActive = false
        this.factoryDone = true
        this.view.shakeIntensity = 0
        this.addNote('Завод: машина затихла, стоило отпустить руки.')
        evt('factory_done')
        this.hud.showDialog({
            badge: '1-Е ЛИЦО · ТИШИНА',
            speaker: 'Паровая машина',
            text: 'Пшшшш… Давление падает. Поршни замирают сами по себе. Тебе больше не нужно держать эту смену.',
            nextLabel: 'Идти к двери в тамбур',
            onNext: () => this.exitFirstPerson(),
        })
    }

    // СЦЕНА 5: Автоматическая сцена осознания (старые руки → чистое зеркало → смена спрайта на hero_old_walk.png)
    private runVestibuleAwareness(): void {
        if (this.vestibuleAware) return
        this.enterFirstPerson(-24, 4)
        this.hud.showDialog({
            badge: '1-Е ЛИЦО · ТИХИЙ ТАМБУР',
            speaker: 'Руки',
            text: 'Я поднимаю перед собой ладони — и впервые вижу правду. Они старые, в глубоких морщинах, шрамах и синих венах.',
            nextLabel: 'Поднять взгляд к чистому зеркалу',
            onNext: () => {
                this.vestibuleAware = true
                this.player.setAge('old')
                this.addNote('Тамбур: отражение старика. На билете проступило «ДОМОЙ».')
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · ЧИСТОЕ ЗЕРКАЛО',
                    speaker: 'Отражение',
                    text: 'Из чистого стекла на меня спокойно смотрит уставший старик. Весь путь я видел себя молодым — пока не вспомнил всю жизнь.',
                    nextLabel: 'Подойти к Проводнице',
                    onNext: () => this.exitFirstPerson(),
                })
            },
        })
    }

    // Точный диалог Сцены 5 с Проводницей
    private runConductorScene5(): void {
        this.hud.showDialog({
            badge: '1-Е ЛИЦО · ЛИЦО МЯГКО ОСВЕЩЕНО',
            speaker: 'Проводница',
            text: 'Вы прошли весь состав. Устали?',
            nextLabel: 'Ответить',
            onNext: () => {
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · ТАМБУР',
                    speaker: 'ГГ (голос старше и глуше)',
                    text: 'Я... я всё вспомнил. И завод, и ребят, и её. Мне ведь больше некуда спешить, да?',
                    nextLabel: 'Дальше',
                    onNext: () => {
                        this.hud.showDialog({
                            badge: '1-Е ЛИЦО · ПРОВОДНИЦА',
                            speaker: 'Проводница',
                            text: 'Никуда. Поезд почти пришёл. Можно ваш билет?',
                            nextLabel: 'Достать билет',
                            onNext: () => this.openTicketPunchView(),
                        })
                    },
                })
            },
        })
    }

    private openTicketPunchView(): void {
        this.hud.showTicketPunch(
            this.ticketPunched,
            () => {
                this.ticketPunched = true
                this.world.moveConductorAside()
                evt('ticket_punched')
                this.openTicketPunchView()
            },
            () => {
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · КОМПОСТЕР — «ЩЁЛК»',
                    speaker: 'Проводница',
                    text: 'Всё верно. Конечная.',
                    nextLabel: 'Спросить о кабине',
                    onNext: () => {
                        this.hud.showDialog({
                            badge: '1-Е ЛИЦО · ТАМБУР',
                            speaker: 'ГГ',
                            text: 'А кто там, в кабине?',
                            nextLabel: 'Слушать',
                            onNext: () => {
                                this.hud.showDialog({
                                    badge: '1-Е ЛИЦО · ПРОВОДНИЦА',
                                    speaker: 'Проводница',
                                    text: 'Тот, кто вёл этот поезд с самого начала. Проходите.',
                                    nextLabel: 'Открыть дверь в кабину',
                                    onNext: () => this.exitFirstPerson(),
                                })
                            },
                        })
                    },
                })
            },
        )
    }

    // Точный диалог Сцены 6 с Молодым ГГ
    private runCabDialogue(): void {
        this.hud.showDialog({
            badge: '1-Е ЛИЦО · КАБИНА МАШИНИСТА',
            speaker: 'Молодой ГГ',
            text: 'Ну привет. Долго же ты шёл.',
            nextLabel: '«Это… я?»',
            onNext: () => {
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · КАБИНА',
                    speaker: 'Молодой ГГ',
                    text: 'Ну а кто ещё мог довести нас сюда? Заходи, не стой в дверях. Посмотри, как тут светло.',
                    nextLabel: 'Подойти к пульту',
                    onNext: () => {
                        this.hud.showDialog({
                            badge: 'РЕДКИЙ, СПОКОЙНЫЙ СТУК КОЛЁС',
                            speaker: 'Молодой ГГ',
                            text: 'Знаешь, я всю дорогу думал — правильно ли мы свернули на тех стрелках. Скажи честно... о чём ты жалеешь больше всего?',
                            choices: [
                                {
                                    id: 'regret-family',
                                    label: 'Что мало был с близкими',
                                    onPick: () => {
                                        this.regretChoice = 'Жалел, что мало был с близкими'
                                        this.runCabQuestion2('Да, времени всегда казалось больше, чем есть на самом деле. Но они знали, что ты их любил. Правда знали.')
                                    },
                                },
                                {
                                    id: 'regret-work',
                                    label: 'Что потратил силы на работу',
                                    onPick: () => {
                                        this.regretChoice = 'Жалел о силах, отданных заводу'
                                        this.runCabQuestion2('Завод забрал много, не спорю. Но ты ведь не сломался. Ты честно отработал свою смену.')
                                    },
                                },
                                {
                                    id: 'regret-none',
                                    label: 'Ни о чём — это была моя дорога',
                                    onPick: () => {
                                        this.regretChoice = 'Ни о чём не жалел — это была моя дорога'
                                        this.runCabQuestion2('(улыбается) Хороший ответ. Значит, всё было не зря.')
                                    },
                                },
                            ],
                        })
                    },
                })
            },
        })
    }

    private runCabQuestion2(reply: string): void {
        this.hud.showDialog({
            badge: '1-Е ЛИЦО · КАБИНА',
            speaker: 'Молодой ГГ',
            text: reply,
            nextLabel: 'Дальше',
            onNext: () => {
                this.hud.showDialog({
                    badge: '1-Е ЛИЦО · КАБИНА',
                    speaker: 'Молодой ГГ',
                    text: 'Если бы прямо сейчас можно было пересесть на другой поезд — начать всё заново, с чистого листа... ты бы пересел?',
                    choices: [
                        {
                            id: 'other-yes',
                            label: 'Да, хотел бы попробовать иначе',
                            onPick: () => {
                                this.anotherTrainChoice = 'Задумался бы о другом маршруте'
                                this.runCabFinalPrompt('Понимаю. Но знаешь, в другом поезде не было бы ни того двора, ни тех песен, ни её голоса. Может, оно и к лучшему, что маршрут один.')
                            },
                        },
                        {
                            id: 'other-no',
                            label: 'Нет. Я бы не встретил тех, кого любил',
                            onPick: () => {
                                this.anotherTrainChoice = 'Выбрал этот же поезд ради тех, кого любил'
                                this.runCabFinalPrompt('Вот и я так думаю. Даже ради пары счастливых вагонов стоило проехать всю эту дорогу.')
                            },
                        },
                    ],
                })
            },
        })
    }

    private runCabFinalPrompt(reply: string): void {
        this.hud.showDialog({
            badge: '1-Е ЛИЦО · КАБИНА',
            speaker: 'Молодой ГГ',
            text: reply,
            nextLabel: 'Дальше',
            onNext: () => {
                this.cabTalkDone = true
                this.hud.showDialog({
                    badge: 'КИВАЕТ НА ГЛАВНЫЙ РЫЧАГ ТОРМОЗА',
                    speaker: 'Молодой ГГ',
                    text: 'Ну всё. Приехали. Остановишь сам?',
                    nextLabel: 'Взяться за рычаг тормоза',
                    onNext: () => this.openBrakeView(),
                })
            },
        })
    }

    private openBrakeView(): void {
        this.hud.showBrakeLever(this.brakeStage, () => {
            this.brakeStage++
            this.world.speedFactor = Math.max(0, 1 - this.brakeStage * 0.25)
            evt('brake_stage', this.brakeStage)

            if (this.brakeStage >= 4) {
                this.world.speedFactor = 0
                this.hud.showWhiteFade()
                setTimeout(() => {
                    const summary = [
                        `Вкус детства: ${this.chosenDish ?? 'домашний обед'}`,
                        this.hasSoldier ? 'В кармане: оловянный солдатик' : 'Память детства',
                        this.regretChoice || 'Честный разговор с собой',
                        this.anotherTrainChoice || 'Один единственный маршрут',
                    ]
                    this.hud.showCredits(summary, () => this.restartGame())
                }, 2000)
                return
            }
            this.openBrakeView()
        })
    }

    private restartGame(): void {
        this.hasTicket = false
        this.ticketLeftOpen = false
        this.ticketRightOpen = false
        this.teaGripped = false
        this.mirrorWiped = [false, false, false, false, false, false, false, false, false]
        this.coupeDoorUnlocked = false
        this.diningUnlocked = false
        this.chosenDish = null
        this.stirStep = 0
        this.glassLifted = false
        this.hasSoldier = false
        this.cassetteDone = false
        this.guitarDone = false
        this.photoDone = false
        this.guitarPegs = [1, 4, 0]
        this.photoPlaced = [false, false, false, false]
        this.factoryDone = false
        this.vestibuleAware = false
        this.ticketPunched = false
        this.cabTalkDone = false
        this.brakeStage = 0
        this.ticketNotes = []
        this.world.speedFactor = 1

        this.player.setAge('young')
        this.hud.setPocket(false, false)
        this.loadCar('coupe')
        this.exitFirstPerson()
        this.start()
    }
}
