import { CAMERA, PLAYER } from './config'
import { Controls } from './controls'
import { Hud, type DialogState } from './hud'
import { Player, PlayerView, evt } from './player'
import { conductorSheet } from './sprites'
import { CARS, type CarDef, type CarId, type HotspotDef } from './story/worldData'

export class GameMode extends System<'game', Scene2D> {
    static after = [PlayerView]
    static before = [Hud]

    player!: Player

    private controls!: Controls
    private hud!: Hud

    private currentCar: CarId = 'coupe'
    private carRoot: Node2D | null = null
    private conductorSprite: (Sprite & { anim: SpriteAnimation }) | null = null
    private markerSprite!: Sprite
    private nearest: HotspotDef | null = null

    private hasTicket = false
    private mirrorWipes = 0
    private mirrorChecked = false
    private diningUnlocked = false
    private childhoodMeal: string | null = null
    private ticketNotes: string[] = []

    onAttach(): void {
        this.controls = this.scene.get(Controls)!
        this.hud = this.scene.get(Hud)!
    }

    setup(): void {
        this.scene.camera.zoom = CAMERA.zoom

        const heroRig = new Node2D()
        const built = heroRig
            .aspect(Player, { scene: this.scene })
            .aspect(PlayerView, { scene: this.scene })
        this.scene.add(built)
        this.player = built.player

        this.markerSprite = new Sprite({
            size: [6, 6],
            color: '#ffd166',
            anchor: [0.5, 0.5],
            renderPriority: 6,
        })
        this.markerSprite.visible = false
        this.scene.add(this.markerSprite)

        this.controls.bindPad(this.hud.getPadButtons())
        this.hud.bindCallbacks(
            () => this.controls.requestInteract(),
            () => this.openTicket(),
        )

        this.player.on('interact', () => this.onInteract())
        this.loadCar('coupe')
    }

    start(): void {
        this.scene.open()
        evt('scene_started', this.currentCar)
        this.openDialog({
            speaker: '…',
            text: 'Стук колес. Я лежу на полке в пустом купе. Ни души. Нужно осмотреться.',
        })
    }

    update(): void {
        if (this.controls.blocked) return
        const car = CARS[this.currentCar]
        const px = this.player.node.x
        const py = this.player.node.y

        let best: HotspotDef | null = null
        let bestDist = Infinity

        for (const h of car.hotspots) {
            const r = h.radius ?? PLAYER.interactRadius
            const d = Math.hypot(h.x - px, h.y - py)
            if (d <= r && d < bestDist) {
                best = h
                bestDist = d
            }
        }

        this.nearest = best
        if (best) {
            this.hud.setNearby(best.label)
            this.markerSprite.visible = true
            this.markerSprite.position = [best.x, best.y + 18]
        } else {
            this.hud.setNearby('')
            this.markerSprite.visible = false
        }
    }

    private loadCar(carId: CarId): void {
        if (this.carRoot) {
            this.scene.remove(this.carRoot)
            this.carRoot.destroy()
        }
        this.conductorSprite = null

        this.currentCar = carId
        const car: CarDef = CARS[carId]
        this.scene.background = car.bg
        this.hud.setCarHeader(car.title, car.subtitle)

        const root = new Node2D()

        const backWall = new Sprite({
            size: [car.width, 26],
            color: '#3a2621',
            position: [0, car.height / 2 - 13],
            anchor: [0.5, 0.5],
        })
        backWall.z = -5

        const floor = new Sprite({
            size: [car.width, car.height - 26],
            color: '#52382c',
            position: [0, -13],
            anchor: [0.5, 0.5],
        })
        floor.z = -4

        const trimBottom = new Sprite({
            size: [car.width + 6, 4],
            color: '#241718',
            position: [0, -car.height / 2 - 2],
            anchor: [0.5, 0.5],
        })
        trimBottom.z = 10

        root.add(backWall, floor, trimBottom)

        for (const p of car.props) {
            const sp = new Sprite({
                size: [p.w, p.h],
                color: p.color,
                position: [p.x, p.y],
                anchor: p.anchor ?? [0.5, 1],
            })
            if (p.z !== undefined) sp.z = p.z
            root.add(sp)
        }

        for (const npc of car.npcs) {
            if (npc.kind === 'conductor') {
                const sp = conductorSheet.make('conductor', {
                    clip: 'idle',
                    direction: this.diningUnlocked ? 'S' : npc.direction,
                    position: [npc.x, this.diningUnlocked ? 6 : npc.y],
                })
                this.conductorSprite = sp
                root.add(sp)
            }
        }

        this.carRoot = root
        this.scene.add(root)
        this.player.teleport(car.spawn[0], car.spawn[1], car.walkBounds)
        this.scene.camera.position = [car.spawn[0], car.spawn[1]]
        evt('car', carId)
    }

    private openDialog(dialog: DialogState): void {
        this.controls.blocked = true
        const originalClose = dialog.onClose
        this.hud.showDialog({
            ...dialog,
            onClose: () => {
                this.controls.blocked = false
                originalClose?.()
            },
        })
    }

    private openTicket(): void {
        if (!this.hasTicket) {
            toast('В карманах пока пусто. Осмотри столик.')
            return
        }
        this.controls.blocked = true
        evt('ticket_open')
        this.hud.showTicket(
            {
                unlocked: true,
                route: this.childhoodMeal ? 'Отправление: ??? → Дом' : 'Станция: [затерто] · Дата: [затерто]',
                notes: this.ticketNotes,
            },
            () => {
                this.controls.blocked = false
            },
        )
    }

    private addTicketNote(note: string): void {
        if (!this.ticketNotes.includes(note)) {
            this.ticketNotes.push(note)
        }
    }

    private onInteract(): void {
        if (!this.nearest) {
            toast('Подойди ближе к предмету или двери')
            return
        }

        const id = this.nearest.id
        evt('interact', id)

        if (id === 'ticket') {
            if (!this.hasTicket) {
                this.hasTicket = true
                this.hud.setTicketUnlocked(true)
                this.addTicketNote('Затертый билет без даты и номера места.')
            }
            this.openDialog({
                speaker: 'Билет',
                text: 'Странный билет. Ни даты, ни номера вагона — только полустертые буквы «CLACK-CLACK». Я убрал его в карман.',
            })
            return
        }

        if (id === 'tea') {
            this.addTicketNote('Вспышка: теплое прикосновение и звон ложки в подстаканнике.')
            this.openDialog({
                speaker: 'Стакан чая',
                text: 'Чай еще теплый. На секунду чудится чья-то рука на плече — тихая, родная. Кто сидел напротив?',
            })
            return
        }

        if (id === 'newspaper') {
            this.addTicketNote('В голове прозвучал знакомый голос из старой газеты.')
            this.openDialog({
                speaker: 'Газета',
                text: 'Год выпуска выцвел. Но строчки сами звучат в голове знакомым голосом — будто кто-то читал мне это вслух.',
            })
            return
        }

        if (id === 'mirror') {
            this.runMirrorSequence()
            return
        }

        if (id === 'door_corridor') {
            if (!this.mirrorChecked) {
                this.openDialog({
                    speaker: 'Дверь купе',
                    text: 'Прежде чем выходить, хочется взглянуть на себя в зеркало на двери…',
                })
                return
            }
            this.loadCar('corridor')
            this.openDialog({
                speaker: 'Коридор',
                text: 'Длинный коридор. Все соседние купе закрыты. Впереди стоит проводница — лица под фуражкой не видно.',
            })
            return
        }

        if (id === 'closed_coupe') {
            this.openDialog({
                speaker: 'Купе',
                text: 'Дверь заперта. Внутри полная тишина.',
            })
            return
        }

        if (id === 'conductor') {
            this.runConductorDialog('Хотите пообедать?')
            return
        }

        if (id === 'to_dining') {
            if (!this.diningUnlocked) {
                this.openDialog({
                    speaker: 'Переход',
                    text: 'Проводница преграждает путь. Нужно сначала поговорить с ней.',
                })
                return
            }
            this.loadCar('dining')
            this.openDialog({
                speaker: 'Вагон-ресторан',
                text: 'Здесь пахнет домом и детством. Знакомые стаканы, теплый свет, за окном золотой закат.',
            })
            return
        }

        if (id === 'dining_glass') {
            this.openDialog({
                speaker: 'Стакан',
                text: 'Точно такой же был на кухне в детстве. Странно, но я помню даже скол на краю.',
            })
            return
        }

        if (id === 'dining_menu') {
            this.runDiningMenu()
            return
        }

        if (id === 'to_platzkart') {
            if (!this.childhoodMeal) {
                this.openDialog({
                    speaker: 'Вагон-ресторан',
                    text: 'На столике лежит меню. Кажется, я не смогу пойти дальше, пока не поем.',
                })
                return
            }
            this.openDialog({
                speaker: 'Дверь в плацкарт',
                text: 'Дальше — Сцена 3 (Плацкарт: юность, первая любовь и друзья).',
            })
        }
    }

    private runMirrorSequence(): void {
        this.mirrorWipes++
        if (this.mirrorWipes === 1) {
            this.openDialog({
                speaker: 'Зеркало',
                text: 'Стекло затянуто белесым туманом. Я провожу по нему ладонью…',
                choices: [
                    { id: 'wipe1', label: 'Протереть еще раз', onPick: () => this.runMirrorSequence() },
                ],
            })
            return
        }
        if (this.mirrorWipes === 2) {
            this.openDialog({
                speaker: 'Зеркало',
                text: 'Туман не сходит. Кажется, там кто-то другой — не тот, кем я себя чувствую…',
                choices: [
                    { id: 'wipe2', label: 'Всмотреться ближе', onPick: () => this.runMirrorSequence() },
                ],
            })
            return
        }

        this.mirrorChecked = true
        this.addTicketNote('Зеркало в купе: отражение скрыто туманом.')
        evt('mirror_done')
        this.openDialog({
            speaker: 'Зеркало',
            text: 'Лица не разобрать. Словно память держит меня молодым, пока я сам не готов увидеть правду. Замок двери тихо щелкнул.',
        })
    }

    private runConductorDialog(promptText: string): void {
        this.openDialog({
            speaker: 'Проводница',
            text: promptText,
            choices: [
                {
                    id: 'give-ticket',
                    label: 'Отдать билет',
                    onPick: () => {
                        evt('conductor_choice', 'ticket')
                        this.runConductorDialog(
                            this.hasTicket
                                ? 'Она молча смотрит сквозь билет, будто его нет. «Хотите пообедать?»'
                                : 'У тебя даже нет билета в руке, но она всё равно молчит. «Хотите пообедать?»',
                        )
                    },
                },
                {
                    id: 'ask-what',
                    label: 'Спросить, что здесь происходит',
                    onPick: () => {
                        evt('conductor_choice', 'ask')
                        this.runConductorDialog('Лица под фуражкой не видно. Ее голос абсолютно спокоен: «Хотите пообедать?»')
                    },
                },
                {
                    id: 'say-yes',
                    label: 'Ответить «Да»',
                    onPick: () => {
                        evt('conductor_choice', 'yes')
                        this.diningUnlocked = true
                        if (this.conductorSprite) {
                            this.conductorSprite.position = [48, 6]
                            this.conductorSprite.anim.play('idle', 'S')
                        }
                        this.addTicketNote('Проводница пропустила в вагон-ресторан.')
                        this.openDialog({
                            speaker: 'Проводница',
                            text: '«Тогда проходите. Вагон-ресторан прямо по коридору.»',
                        })
                    },
                },
            ],
        })
    }

    private runDiningMenu(): void {
        const pickMeal = (meal: string, memory: string) => {
            this.childhoodMeal = meal
            this.addTicketNote(`Детство: ${meal}.`)
            evt('meal', meal)
            this.openDialog({
                speaker: meal,
                text: memory,
            })
        }

        this.openDialog({
            speaker: 'Меню детства',
            text: 'Названия написаны знакомым почерком. Сердце сжимается от тепла. Что выбрать?',
            choices: [
                {
                    id: 'meal-1',
                    label: 'Бабушкины блины со сгущенкой',
                    onPick: () => pickMeal('Блины со сгущенкой', 'Сладкий вкус воскресного утра. За окном мелькают березы. Дверь в следующий вагон открыта.'),
                },
                {
                    id: 'meal-2',
                    label: 'Картошка с укропом и котлета',
                    onPick: () => pickMeal('Картошка с котлетой', 'Пахнет летом на даче после дождя. Становится легче дышать. Можно идти дальше.'),
                },
                {
                    id: 'meal-3',
                    label: 'Какао с пенкой и булка',
                    onPick: () => pickMeal('Какао с пенкой', 'Тепло разливается по ладоням — точно как в детском саду зимой. Впереди открылся проход.'),
                },
            ],
        })
    }
}
