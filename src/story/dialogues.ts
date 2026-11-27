import type { DialogueNode, GameState } from '../state'

export function resolveDialogue(id: string, state: GameState): DialogueNode {
    switch (id) {
        // --- СЦЕНА 1: КУПЕ ---
        case 'coupe_ticket':
            if (!state.flags.hasTicket) {
                return {
                    id: 'coupe_ticket',
                    speaker: 'Затёртый билет',
                    text: 'На столике лежит билет. Ни даты, ни номера места, ни станции назначения. Только еле читаемый штамп: «CLACK-CLACK».',
                    effect: 'pickup_ticket',
                    choices: [{ id: 'ok', label: 'Убрать в карман' }],
                }
            }
            return {
                id: 'coupe_ticket_again',
                speaker: 'Столик',
                text: 'На скатерти остался только выцветший след от билета. Сам он уже у меня в кармане.',
                choices: [{ id: 'ok', label: 'Отойти' }],
            }

        case 'coupe_tea':
            return {
                id: 'coupe_tea',
                speaker: 'Стакан в подстаканнике',
                text: 'Чай ещё тёплый. Едва пальцы касаются металла — по коже пробегает знакомое, очень бережное тепло… будто кто-то держит меня за руку.',
                effect: 'inspected_tea',
                choices: [{ id: 'ok', label: '…Чьи это руки?' }],
            }

        case 'coupe_newspaper':
            return {
                id: 'coupe_newspaper',
                speaker: 'Старая газета',
                text: 'Строчки плывут, год выпуска стёрт. Но на секунду в голове ясно звучит родной голос — что-то важное, о чём меня просили не забыть.',
                effect: 'inspected_newspaper',
                choices: [{ id: 'ok', label: 'Отложить газету' }],
            }

        case 'coupe_mirror': {
            if (state.flags.mirrorDone) {
                return {
                    id: 'coupe_mirror_open',
                    speaker: 'Дверь купе',
                    text: 'Зеркало снова затянуло белой дымкой. Замок уже щёлкнул — дверь в коридор открыта.',
                    choices: [
                        { id: 'go_corridor', label: 'Выйти в коридор', effect: 'enter_corridor' },
                        { id: 'stay', label: 'Остаться ещё на секунду' },
                    ],
                }
            }
            if (state.mirrorWipes === 0) {
                return {
                    id: 'coupe_mirror_0',
                    speaker: 'Зеркало на двери',
                    text: 'Стекло полностью затянуто плотным туманом. Я вижу только размытый силуэт… и почему-то боюсь вглядываться.',
                    choices: [
                        { id: 'wipe', label: 'Протереть зеркало рукой', effect: 'wipe_mirror', nextNode: 'coupe_mirror' },
                        { id: 'back', label: 'Отойти' },
                    ],
                }
            }
            if (state.mirrorWipes === 1) {
                return {
                    id: 'coupe_mirror_1',
                    speaker: 'Зеркало на двери',
                    text: 'Туман на мгновение расступается. Странно… мне казалось, я молодой, но в глубине стекла мелькнуло серебро волос.',
                    choices: [
                        { id: 'wipe', label: 'Протереть сильнее', effect: 'wipe_mirror', nextNode: 'coupe_mirror' },
                    ],
                }
            }
            return {
                id: 'coupe_mirror_2',
                speaker: 'Зеркало на двери',
                text: 'Дымка тут же смыкается обратно, стирая лицо. Где-то внутри двери тихо щёлкает замок.',
                effect: 'unlock_coupe_door',
                choices: [
                    { id: 'go_corridor', label: 'Открыть дверь в коридор', effect: 'enter_corridor' },
                    { id: 'stay', label: 'Оглядеться ещё раз' },
                ],
            }
        }

        // --- СЦЕНА 1: КОРИДОР И ПРОВОДНИЦА ---
        case 'corridor_locked':
            return {
                id: 'corridor_locked',
                speaker: 'Закрытое купе',
                text: 'Ручка не поддаётся. Все купе в этом вагоне заперты. За дверью слышен только мерный стук колёс.',
                choices: [{ id: 'ok', label: 'Идти дальше' }],
            }

        case 'conductor_intro':
            if (state.flags.diningUnlocked) {
                return {
                    id: 'conductor_after',
                    speaker: 'Проводница',
                    text: 'Она спокойно стоит в стороне, лицо по-прежнему скрыто козырьком фуражки. Дорога в вагон-ресторан открыта.',
                    choices: [{ id: 'ok', label: 'Пройти к двери' }],
                }
            }
            return {
                id: 'conductor_question',
                speaker: 'Проводница',
                text: 'Из-под белой фуражки не видно глаз. Она не удивлена, будто давно ждала. Голос ровный и тихий: «Хотите пообедать?»',
                choices: [
                    { id: 'give_ticket', label: 'Отдать билет', nextNode: 'conductor_ticket' },
                    { id: 'ask_what', label: 'Спросить, что здесь происходит', nextNode: 'conductor_what' },
                    { id: 'say_yes', label: 'Ответить «Да»', nextNode: 'conductor_yes' },
                ],
            }

        case 'conductor_ticket':
            return {
                id: 'conductor_ticket',
                speaker: 'Проводница',
                text: state.flags.hasTicket
                    ? 'Я протягиваю затёртый билет. Проводница даже не смотрит на него — словно в моей руке ничего нет. Пауза. «Хотите пообедать?»'
                    : 'Я хлопаю себя по карманам — билета нет, но ей всё равно. Она молчит и спокойно ждёт. «Хотите пообедать?»',
                choices: [
                    { id: 'give_ticket', label: 'Снова протянуть билет', nextNode: 'conductor_ticket' },
                    { id: 'ask_what', label: 'Спросить, что здесь происходит', nextNode: 'conductor_what' },
                    { id: 'say_yes', label: 'Ответить «Да»', nextNode: 'conductor_yes' },
                ],
            }

        case 'conductor_what':
            return {
                id: 'conductor_what',
                speaker: 'Проводница',
                text: 'Поезд мягко качнуло на стыке рельсов. Она не отвечает ни на один вопрос и лишь чуть наклоняет голову: «Хотите пообедать?»',
                choices: [
                    { id: 'give_ticket', label: 'Отдать билет', nextNode: 'conductor_ticket' },
                    { id: 'ask_what', label: 'Настоять на ответе', nextNode: 'conductor_what' },
                    { id: 'say_yes', label: 'Ответить «Да»', nextNode: 'conductor_yes' },
                ],
            }

        case 'conductor_yes':
            return {
                id: 'conductor_yes',
                speaker: 'Проводница',
                text: 'Едва заметный кивок. Она бесшумно отступает в сторону, освобождая проход к тяжёлой двери с золотистым светом за стеклом.',
                effect: 'unlock_dining',
                choices: [{ id: 'ok', label: 'Пройти в вагон-ресторан' }],
            }

        case 'door_to_dining':
            if (!state.flags.diningUnlocked) {
                return {
                    id: 'door_locked',
                    speaker: 'Проход закрыт',
                    text: 'Проводница перегораживает узкий коридор. Нужно сначала поговорить с ней.',
                    choices: [{ id: 'ok', label: 'Вернуться' }],
                }
            }
            return {
                id: 'door_open',
                speaker: 'Вагон-ресторан',
                text: 'Из-за двери тянет знакомым сладковатым теплом, от которого сжимается сердце.',
                choices: [
                    { id: 'go', label: 'Войти внутрь', effect: 'enter_dining' },
                    { id: 'stay', label: 'Подождать' },
                ],
            }

        // --- СЦЕНА 2: ВАГОН-РЕСТОРАН (ДЕТСТВО) ---
        case 'dining_glasses':
            return {
                id: 'dining_glasses',
                speaker: 'Гранёные стаканы',
                text: 'Точно такие же стояли дома на кухне в воскресенье утром. Внутри будто слышится звон ложечки и чей-то добрый смех.',
                choices: [{ id: 'ok', label: 'Улыбнуться' }],
            }

        case 'dining_menu':
            if (state.flags.ateChildhood) {
                return {
                    id: 'dining_menu_done',
                    speaker: 'Пустая тарелка',
                    text: 'На душе стало непривычно светло. В кармане чуть потеплел билет — на нём проступила первая строчка. Пора идти дальше.',
                    choices: [{ id: 'ok', label: 'Встать из-за стола' }],
                }
            }
            return {
                id: 'dining_menu_choose',
                speaker: 'Меню дня',
                text: 'Невидимая рука оставляет на скатерти карточку. Названия странные… но я точно знаю вкус каждого из них с самого детства:',
                choices: [
                    { id: 'dish_1', label: 'Бабушкины оладьи с малиной', effect: 'eat_pancakes', nextNode: 'dining_after_eat' },
                    { id: 'dish_2', label: 'Тёплое молоко с пенкой и мёдом', effect: 'eat_milk', nextNode: 'dining_after_eat' },
                    { id: 'dish_3', label: 'Картошка с укропом с дачи', effect: 'eat_potato', nextNode: 'dining_after_eat' },
                ],
            }

        case 'dining_after_eat':
            return {
                id: 'dining_after_eat',
                speaker: 'Воспоминание',
                text: 'С первой ложкой мир на секунду становится ярче и меньше — словно я снова не достаю ногами до пола. На билете в кармане проступает первая запись.',
                choices: [{ id: 'ok', label: 'Осмотреться и идти дальше' }],
            }

        case 'door_to_platzkart':
            if (!state.flags.ateChildhood) {
                return {
                    id: 'platzkart_wait',
                    speaker: 'Дверь в следующий вагон',
                    text: 'За дверью слышен далёкий шум голосов и гитары, но ноги сами тянут к накрытому столику. Нужно заглянуть в меню.',
                    choices: [{ id: 'ok', label: 'Вернуться к столику' }],
                }
            }
            return {
                id: 'platzkart_preview',
                speaker: 'Тамбур → Вагон-плацкарт',
                text: 'Оттуда доносится шум юности, звон кружек и смех друзей. (Сцена 3 «Плацкарт», Сцена 4 «Технический вагон» и Финал в кабине машиниста готовы к подключению в следующем шаге!)',
                choices: [
                    { id: 'ticket', label: 'Открыть Билет', effect: 'open_ticket' },
                    { id: 'ok', label: 'Продолжить осмотр' },
                ],
            }

        default:
            return {
                id: 'fallback',
                speaker: '…',
                text: 'Только мерный стук колёс.',
                choices: [{ id: 'ok', label: 'Закрыть' }],
            }
    }
}
