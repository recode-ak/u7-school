import {
  GetGroupInviteUcDef,
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  SetNextPreferenceUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { GROUP_INVITE_EXAMPLE_URL } from '../shared/group-invite-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';
import { STREAM_NEXT_TEXTS, StreamNextFields } from './stream-next-data';

const STREAM = 'e1a2b3c4-2222-4a5b-8c6d-7e8f90a1b202';
const TITLE = 'Fullstack JavaScript — осень';

/**
 * «Что дальше?»: выпускник решает, оставаться ли в группе школы после
 * потока. Исход записи и выбор — из `GetStudentInStreamUcDef`, название —
 * из `GetStreamUcDef`, ссылка школы в группу — из `GetGroupInviteUcDef` (после
 * выбора «дальше» или «повторить»); доступность действий экран из статуса не выводит, её
 * несут флаги данных (D-72). После выбора экран остаётся и перечитывает себя.
 *
 * @see ../../../../../frontend/streams/logic/src/choose-next/stream-next.scode.test.ts
 */
export const StreamNextScreenDef = ScreenDef.define({
  name: 'streamNext',
  label: '🤔 Что дальше?',
  description:
    'Выбор выпускника после потока: учиться дальше, повторить модуль или пока не решать; показывает исход записи и текущий выбор.',
  hint: 'Остаться в группе школы или уйти — реши сам',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef, GetStudentInStreamUcDef, GetGroupInviteUcDef],
  data: v.object(StreamNextFields),
  actions: {
    wantsNext: {
      label: '🎯 Хочу учиться дальше',
      description:
        'Записывает выбор «учиться дальше»; доступно только после пройденного модуля.',
      hint: 'Следующий модуль или поток — останешься в группе школы',
      uc: SetNextPreferenceUcDef,
    },
    wantsRepeat: {
      label: '🔁 Хочу повторить',
      description:
        'Записывает выбор «повторить модуль»; доступно после любого исхода завершённой записи.',
      hint: 'Пройти модуль ещё раз — останешься в группе школы',
      uc: SetNextPreferenceUcDef,
    },
    undecided: {
      label: '🤔 Пока не решил',
      description:
        'Записывает выбор «пока не решил»; доступно после любого исхода завершённой записи.',
      hint: 'Останешься в группе, пока жива тема потока',
      uc: SetNextPreferenceUcDef,
    },
    toStream: {
      label: 'К потоку',
      description: 'Возврат в карточку потока.',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
  },
  catches: [StudentErrors.NOT_COMPLETED, StudentErrors.NEXT_NOT_ALLOWED],
  examples: {
    advanced: {
      label: 'Прошёл, выбора не делал',
      description:
        'Завершённая запись с пройденным модулем: доступны все три выбора.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        choiceNoteLabel: STREAM_NEXT_TEXTS.advanced,
        preferenceLabel: STREAM_NEXT_TEXTS.preference.undecided,
        canChooseNext: true,
        canChooseRepeat: true,
      },
    },
    advancedChosen: {
      label: 'Прошёл, выбор сделан',
      description:
        'Выбор «повторить» записан: строка «Твой выбор» его называет, ниже — кнопка «Войти в группу» со ссылкой школы.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        choiceNoteLabel: STREAM_NEXT_TEXTS.advanced,
        preferenceLabel: STREAM_NEXT_TEXTS.preference.wants_repeat,
        canChooseNext: true,
        canChooseRepeat: true,
        groupInviteUrl: GROUP_INVITE_EXAMPLE_URL,
      },
    },
    notAdvanced: {
      label: 'Не прошёл',
      description:
        'Завершённая запись без пройденного модуля: «дальше» отключено с причиной, «повторить» и «пока не решил» доступны.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        choiceNoteLabel: STREAM_NEXT_TEXTS.notAdvanced,
        preferenceLabel: STREAM_NEXT_TEXTS.preference.undecided,
        canChooseNext: false,
        canChooseRepeat: true,
      },
    },
    studying: {
      label: 'Ещё учится',
      description:
        'Запись не завершена: строка-причина, из действий — только «К потоку».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        noteLabel: STREAM_NEXT_TEXTS.studying,
        canChooseNext: false,
        canChooseRepeat: false,
      },
    },
    abandoned: {
      label: 'Ушёл из потока',
      description: 'Запись снята: выбирать нечего.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        noteLabel: STREAM_NEXT_TEXTS.left,
        canChooseNext: false,
        canChooseRepeat: false,
      },
    },
    notEnrolled: {
      label: 'Записи нет',
      description:
        'Адрес открыл человек без записи в этом потоке: выбирать нечего.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        noteLabel: STREAM_NEXT_TEXTS.nobody,
        canChooseNext: false,
        canChooseRepeat: false,
      },
    },
  },
});
