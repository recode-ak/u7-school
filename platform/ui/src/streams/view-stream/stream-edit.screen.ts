import {
  EditStreamUcDef,
  GetStreamEnrollmentKeyUcDef,
  GetStreamUcDef,
  StreamErrors,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, fieldLong, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamCardFields } from '../shared/stream-data';
import { START_INPUT } from '../shared/stream-start';
import { StreamCardScreenDef } from './stream-card.screen';

const STREAM = 'e1a2b3c4-2222-4a5b-8c6d-7e8f90a1b202';

/** Старт потока примеров: 01.09.2026 19:00 по Уральску (UTC+5). */
const START = Date.UTC(2026, 8, 1, 14);

/** Поля правки примеров. */
const EDIT = {
  title: 'Fullstack JavaScript — осень',
  description:
    'Девять недель практики: от синтаксиса до первого проекта в команде.',
  startDate: START,
  venue: 'ул. Щукина, 5',
  canEditDescription: true,
  canEditEnrollment: true,
  version: 3,
} as const;

/**
 * Правка потока (D-72, D-57): две формы — описание (название, место, тексты)
 * и набор (старт и кодовое слово, только до старта). Карточка ведёт сюда одной
 * кнопкой «✏️ Изменить»; после правки — снова карточка. Права — из ответа
 * `GetStreamUcDef`, версия потока — в обеих формах.
 *
 * @see ./stream-edit.scode.test.ts
 */
export const StreamEditScreenDef = ScreenDef.define({
  name: 'streamEdit',
  label: '✏️ Изменить поток',
  description:
    'Что можно изменить в потоке и как: «Описание» — название, место, описание, цель, результат, правила, аудитория и «Дополнительно»; «Набор» — старт и кодовое слово, только пока идёт набор (после старта — отключена с причиной). Данные — `GetStreamUcDef` (поля, права, версия) и слово `GetStreamEnrollmentKeyUcDef`; после правки — карточка потока.',
  hint: 'Изменить описание, старт или кодовое слово потока',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef, GetStreamEnrollmentKeyUcDef],
  data: v.object({
    title: StreamCardFields.title,
    description: StreamCardFields.description,
    startDate: StreamCardFields.startDate,
    venue: StreamCardFields.venue,
    goal: StreamCardFields.goal,
    result: StreamCardFields.result,
    rules: StreamCardFields.rules,
    targetAudience: StreamCardFields.targetAudience,
    additional: StreamCardFields.additional,
    enrollmentKey: StreamCardFields.enrollmentKey,
    canEditDescription: StreamCardFields.canEditDescription,
    canEditEnrollment: StreamCardFields.canEditEnrollment,
    version: StreamCardFields.version,
  }),
  actions: {
    editDescription: {
      label: '✏️ Описание',
      description:
        'Правка названия, места и текстов потока: описание, цель, результат, правила, аудитория, дополнительно.',
      hint: 'Название, место, описание, цель, результат, правила, аудитория и «Дополнительно»',
      uc: EditStreamUcDef,
      fields: [
        'title',
        'venue',
        { name: 'description', show: [fieldLong()] },
        { name: 'goal', show: [fieldLong()] },
        { name: 'result', show: [fieldLong()] },
        { name: 'rules', show: [fieldLong()] },
        { name: 'targetAudience', show: [fieldLong()] },
        { name: 'additional', show: [fieldLong()] },
      ],
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
    editEnrollment: {
      label: '✏️ Набор',
      description:
        'Правка даты и времени старта и кодового слова потока; только пока идёт набор.',
      hint: 'Старт и кодовое слово — до старта потока',
      uc: EditStreamUcDef,
      fields: [
        { name: 'startDate', schema: v.optional(START_INPUT) },
        'enrollmentKey',
      ],
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
    toCard: {
      label: '⬅️ К потоку',
      description: 'Карточка потока без правки.',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
  },
  catches: [
    { error: StreamErrors.START_IN_PAST, field: 'startDate' },
    StreamErrors.ENROLLMENT_FIELDS_LOCKED,
    StreamErrors.ARCHIVED_READONLY,
  ],
  examples: {
    enrolling: {
      label: 'Идёт набор',
      description: 'Можно править всё: «✏️ Описание» и «✏️ Набор»; слово задано.',
      params: { streamId: STREAM },
      data: { ...EDIT, enrollmentKey: 'зимний-набор' },
    },
    started: {
      label: 'Поток идёт',
      description:
        'Набор закрыт: «✏️ Описание» доступно, «✏️ Набор» отключена с причиной.',
      params: { streamId: STREAM },
      data: { ...EDIT, canEditEnrollment: false },
    },
  },
});
