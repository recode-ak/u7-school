import {
  GetModulePlaceUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetGroupInviteUcDef,
  GetStreamUcDef,
  GetStudentInStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { GROUP_INVITE_EXAMPLE_URL } from '../shared/group-invite-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';
import { StreamNextChosenFields } from './stream-next-data';

const STREAM = 'e1a2b3c4-2222-4a5b-8c6d-7e8f90a1b202';
const TITLE = 'Fullstack JavaScript — осень';

/**
 * Итог выбора «Что дальше?»: какой выбор записан и что из него следует. Сюда
 * ведёт любой из трёх выборов, чтобы человек видел результат нажатия. После
 * «дальше» или «повторить» — ссылка школы в группу студентов. Назад, в уже
 * сделанный выбор, экран не ведёт: «Назад» гасит представление (`docs/ux.md`
 * § 2), передумать можно с карточки потока.
 *
 * @see ../../../../../frontend/streams/logic/src/choose-next/stream-next-chosen.scode.test.ts
 */
export const StreamNextChosenScreenDef = ScreenDef.define({
  name: 'streamNextChosen',
  label: '✅ Выбор записан',
  description:
    'Итог выбора выпускника после потока: записанный выбор и что из него следует — приглашение на следующий модуль или на повтор, срок в группе у «пока не решил». После «дальше» или «повторить» — ссылка школы в группу студентов (`GetGroupInviteUcDef`). Выбор и исход — своей записи (`GetStudentInStreamUcDef`): без записанного выбора — только строка «выбор не найден».',
  hint: 'Что записано и что будет дальше',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [
    GetStreamUcDef,
    GetStudentInStreamUcDef,
    GetGroupInviteUcDef,
    GetModulePlaceUcDef,
    GetModuleUcDef,
  ],
  data: v.object(StreamNextChosenFields),
  actions: {
    toStream: {
      label: '📋 К потоку',
      description:
        'Карточка потока: там же можно передумать — «🤔 Что дальше?».',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
  },
  examples: {
    next: {
      label: 'Учиться дальше',
      description:
        '«Хочу учиться дальше»: приглашение на следующий модуль курса и ссылка в группу студентов.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        choice: {
          preference: 'wants_next',
          nextModuleTitle: 'React и SPA',
          groupInviteUrl: GROUP_INVITE_EXAMPLE_URL,
        },
      },
    },
    lastModule: {
      label: 'Дальше — курс пройден',
      description:
        '«Хочу учиться дальше» после последнего модуля курса: приглашать некуда, новый курс — в каталоге.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        choice: {
          preference: 'wants_next',
          isLastModule: true,
          groupInviteUrl: GROUP_INVITE_EXAMPLE_URL,
        },
      },
    },
    repeat: {
      label: 'Повторить',
      description:
        '«Хочу повторить»: приглашение на этот модуль и ссылка в группу студентов.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        choice: {
          preference: 'wants_repeat',
          groupInviteUrl: GROUP_INVITE_EXAMPLE_URL,
        },
      },
    },
    undecided: {
      label: 'Пока не решил',
      description:
        '«Пока не решил»: в группе до удаления темы потока, приглашений нет; ссылки в группу нет.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        choice: { preference: 'undecided', topicRemovalDay: '2026-12-11' },
      },
    },
    noInvite: {
      label: 'Дальше, ссылки нет',
      description:
        '«Хочу учиться дальше», а ссылку в группу школа не задала: без кнопки «Войти в группу».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        choice: { preference: 'wants_next', nextModuleTitle: 'React и SPA' },
      },
    },
    noChoice: {
      label: 'Выбора нет',
      description:
        'Адрес открыл не выпускник или выбор не записан: строка «выбор не найден» и «К потоку».',
      params: { streamId: STREAM },
      data: { streamTitle: TITLE },
    },
  },
});
