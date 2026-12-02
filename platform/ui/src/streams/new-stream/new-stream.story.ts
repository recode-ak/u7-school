import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../view-stream/view-stream.story';
import { StreamCreateScreenDef } from './stream-create.screen';
import { StreamModulePickScreenDef } from './stream-module-pick.screen';
// gen:imports

/**
 * Новый поток: ментор выбирает опубликованный модуль, задаёт название, день
 * старта и кодовое слово — поток создаётся в наборе, человек попадает на его
 * карточку. Дверь — «➕ Создать поток» в инструментах ментора, мост ведёт её на
 * выбор модуля; право создавать исполняет `createStream` (отказ — на отправке
 * формы). Выход «Мои потоки» принимает мост старого механизма.
 */
export const NewStreamStoryDef = StoryDef.define({
  name: 'newStream',
  label: 'Новый поток',
  description:
    'Ментор открывает набор на модуль курса: выбирает модуль, называет поток, ставит день старта и при желании кодовое слово.',
  hint: 'Открой набор на модуль: название, дата старта и кодовое слово',
  callers: ['user'],
  goal: 'чтобы быстро открыть набор на модуль и не заполнять его поля заново',
  start: StreamModulePickScreenDef,
  screens: [
    StreamModulePickScreenDef,
    StreamCreateScreenDef,
    // gen:screens
  ],
  outcomes: {
    myStreams: {
      label: 'К моим потокам',
      description: 'Ментор отказался от нового потока и пошёл к своим потокам.',
      exits: [
        StreamModulePickScreenDef.exits.myStreams,
        StreamCreateScreenDef.exits.myStreams,
      ],
    },
  },
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});
