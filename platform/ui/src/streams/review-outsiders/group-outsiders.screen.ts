import {
  ExcludeOutsiderUcDef,
  GroupParticipantErrors,
  KeepOutsiderUcDef,
  ListGroupOutsidersUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { LONG_STUDENT_NAME } from '../shared/inactivity-data';
import {
  GROUP_EXAMPLE_AT,
  GROUP_EXAMPLE_IDS,
  GROUP_OUTSIDER_CONFIRM,
  GroupOutsiderKeepRow,
  GroupOutsiderRow,
  LONG_NICK,
  STUDENT_GROUP_EXAMPLE,
} from '../shared/student-group-data';

const FIRST_ROW = {
  participantId: GROUP_EXAMPLE_IDS.participant,
  label: `🚪 Исключить: ${STUDENT_GROUP_EXAMPLE.name}`,
  name: STUDENT_GROUP_EXAMPLE.name,
  nick: STUDENT_GROUP_EXAMPLE.nick,
  since: GROUP_EXAMPLE_AT.first,
  directClosed: false,
} as const;

const SECOND_ROW = {
  participantId: GROUP_EXAMPLE_IDS.second,
  label: '🚪 Исключить: Иван Петров',
  name: 'Иван Петров',
  since: GROUP_EXAMPLE_AT.second,
  directClosed: false,
} as const;

/** Строки «Оставить» примеров — те же люди, что в строках списка. */
const KEEP_ROWS = [
  {
    participantId: GROUP_EXAMPLE_IDS.participant,
    label: `✅ Оставить: ${STUDENT_GROUP_EXAMPLE.name}`,
  },
  {
    participantId: GROUP_EXAMPLE_IDS.second,
    label: '✅ Оставить: Иван Петров',
  },
] as const;

/**
 * «Участники без основания»: организатор видит вошедших в группу студентов без
 * основания и решает по каждому — исключить или оставить. Строки — из
 * `ListGroupOutsidersUcDef` в порядке домена (давние первыми), имя и ник — из
 * `GetUsersByIdsUcDef`; основание пересчитывает домен, экран его не выводит.
 * «Исключить» и «Оставить» — действия строки с подтверждением, у каждого свой
 * список: UI-38 разрешает одно действие строки на список, поэтому «Оставить»
 * идёт по `keepRows` — тем же людям в том же порядке (обход, DISC-OS-42).
 * После решения список перечитывается.
 */
export const GroupOutsidersScreenDef = ScreenDef.define({
  name: 'groupOutsiders',
  label: 'Участники без основания',
  description:
    'Вошедшие в группу студентов без основания: имя, ник и момент входа, у кого личный чат с ботом закрыт — пометка ✉️; у каждого человека «Исключить» и «Оставить» с подтверждением. Оставленного больше не спрашивают, пока он не выйдет из группы.',
  hint: 'Реши, кого исключить из группы, а кого оставить',
  params: v.strictObject({}),
  reads: [ListGroupOutsidersUcDef, GetUsersByIdsUcDef],
  data: v.object({
    outsiders: v.pipe(
      v.array(GroupOutsiderRow),
      v.description('Участники без основания в порядке показа'),
    ),
    keepRows: v.pipe(
      v.array(GroupOutsiderKeepRow),
      v.description('Подписи «Оставить» по строкам списка, в его порядке'),
    ),
  }),
  actions: {
    exclude: {
      label: '🚪 Исключить',
      description:
        'Исключает выбранного участника из группы студентов; бот пишет ему причину и как вернуться.',
      hint: 'Вывести из группы — бот напишет ему почему',
      uc: ExcludeOutsiderUcDef,
      input: v.object({ participantId: F.uuid('участника группы') }),
      row: { list: 'outsiders', key: 'participantId', label: 'label' },
      confirm: GROUP_OUTSIDER_CONFIRM.exclude,
    },
    keep: {
      label: '✅ Оставить',
      description:
        'Оставляет выбранного участника в группе студентов: решение организатора — его основание, больше о нём не спрашивают.',
      hint: 'Оставить человека в группе студентов',
      uc: KeepOutsiderUcDef,
      input: v.object({ participantId: F.uuid('участника группы') }),
      row: { list: 'keepRows', key: 'participantId', label: 'label' },
      confirm: GROUP_OUTSIDER_CONFIRM.keep,
    },
  },
  catches: [
    GroupParticipantErrors.NOT_FOUND,
    GroupParticipantErrors.NOT_OUTSIDER,
    GroupParticipantErrors.HAS_BASIS,
  ],
  examples: {
    list: {
      label: 'Два участника',
      description:
        'Вошедшие без основания, давний первым: у каждого «Исключить» и «Оставить».',
      params: {},
      data: { outsiders: [FIRST_ROW, SECOND_ROW], keepRows: KEEP_ROWS },
    },
    empty: {
      label: 'Список пуст',
      description: 'Участников без основания нет: действий нет.',
      params: {},
      data: { outsiders: [], keepRows: [] },
    },
    closedChat: {
      label: 'Личный чат закрыт',
      description:
        'У первого участника личный чат с ботом закрыт: у его строки пометка ✉️ — бот ему не напишет, второй — без пометки.',
      params: {},
      data: {
        outsiders: [{ ...FIRST_ROW, directClosed: true }, SECOND_ROW],
        keepRows: KEEP_ROWS,
      },
    },
    long: {
      label: 'Длинное имя и ник',
      description:
        'Длинные имя и ник участника — подписи строки обрезаны до предела кнопки.',
      params: {},
      data: {
        outsiders: [
          {
            participantId: GROUP_EXAMPLE_IDS.participant,
            label: '🚪 Исключить: Абдуллаева-Кенжебаева Айгерим …',
            name: LONG_STUDENT_NAME,
            nick: LONG_NICK,
            since: GROUP_EXAMPLE_AT.first,
            directClosed: false,
          },
        ],
        keepRows: [
          {
            participantId: GROUP_EXAMPLE_IDS.participant,
            label: '✅ Оставить: Абдуллаева-Кенжебаева Айгерим С…',
          },
        ],
      },
    },
  },
});
