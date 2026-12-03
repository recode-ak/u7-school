import {
  ExcludeOutsiderUcDef,
  GroupParticipantErrors,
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
} as const;

const SECOND_ROW = {
  participantId: GROUP_EXAMPLE_IDS.second,
  label: '🚪 Исключить: Иван Петров',
  name: 'Иван Петров',
  since: GROUP_EXAMPLE_AT.second,
} as const;

/**
 * «Участники без основания»: организатор видит вошедших в группу студентов без
 * основания и исключает их. Строки — из `ListGroupOutsidersUcDef` в порядке
 * домена (давние первыми), имя и ник — из `GetUsersByIdsUcDef`; основание
 * пересчитывает домен, экран его не выводит. Исключение — одно действие
 * строки с подтверждением (UI-38); после него список перечитывается.
 */
export const GroupOutsidersScreenDef = ScreenDef.define({
  name: 'groupOutsiders',
  label: 'Участники без основания',
  description:
    'Вошедшие в группу студентов без основания: имя, ник и момент входа, действие «Исключить» у каждой строки с подтверждением.',
  hint: 'Выведи из группы тех, у кого нет основания',
  params: v.strictObject({}),
  reads: [ListGroupOutsidersUcDef, GetUsersByIdsUcDef],
  data: v.object({
    outsiders: v.pipe(
      v.array(GroupOutsiderRow),
      v.description('Участники без основания в порядке показа'),
    ),
  }),
  actions: {
    exclude: {
      label: '🚪 Исключить',
      description:
        'Исключает выбранного участника из группы студентов; вернуться он сможет по ссылке с заявкой.',
      hint: 'Вывести участника из группы студентов',
      uc: ExcludeOutsiderUcDef,
      input: v.object({ participantId: F.uuid('участника группы') }),
      row: { list: 'outsiders', key: 'participantId', label: 'label' },
      confirm: {
        label: 'Исключить участника из группы студентов?',
        description:
          'Человек выйдет из группы. Вернуться он сможет по ссылке с заявкой.',
      },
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
        'Вошедшие без основания, давний первым: у каждого «Исключить».',
      params: {},
      data: { outsiders: [FIRST_ROW, SECOND_ROW] },
    },
    empty: {
      label: 'Список пуст',
      description: 'Участников без основания нет: действий нет.',
      params: {},
      data: { outsiders: [] },
    },
    long: {
      label: 'Длинное имя и ник',
      description:
        'Длинные имя и ник участника — подпись строки обрезана до предела кнопки.',
      params: {},
      data: {
        outsiders: [
          {
            participantId: GROUP_EXAMPLE_IDS.participant,
            label: '🚪 Исключить: Абдуллаева-Кенжебаева Айгерим …',
            name: LONG_STUDENT_NAME,
            nick: LONG_NICK,
            since: GROUP_EXAMPLE_AT.first,
          },
        ],
      },
    },
  },
});
