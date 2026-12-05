import {
  EditStreamUcDef,
  GetStreamEnrollmentKeyUcDef,
  GetStreamUcDef,
  StreamErrors,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamCardFields } from '../shared/stream-data';
import {
  STREAM_ADDITIONAL_SCHEMA,
  STREAM_AUDIENCE_SCHEMA,
  STREAM_DESCRIPTION_SCHEMA,
  STREAM_GOAL_SCHEMA,
  STREAM_KEY_EDIT_SCHEMA,
  STREAM_RESULT_SCHEMA,
  STREAM_RULES_SCHEMA,
  STREAM_START_SCHEMA,
  STREAM_TITLE_SCHEMA,
  STREAM_VENUE_EDIT_SCHEMA,
} from '../shared/stream-form';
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
 * Правка потока: две формы, которые раньше стояли на карточке, — описание
 * (название, место, тексты) и набор (старт и кодовое слово, только до
 * старта). Карточка ведёт сюда одной кнопкой «✏️ Изменить»; после правки —
 * снова карточка. Права — из ответа `GetStreamUcDef` (D-72), версия потока —
 * в обеих формах (D-57).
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
      input: v.object({
        title: v.optional(STREAM_TITLE_SCHEMA),
        venue: STREAM_VENUE_EDIT_SCHEMA,
        description: v.optional(STREAM_DESCRIPTION_SCHEMA),
        goal: STREAM_GOAL_SCHEMA,
        result: STREAM_RESULT_SCHEMA,
        rules: STREAM_RULES_SCHEMA,
        targetAudience: STREAM_AUDIENCE_SCHEMA,
        additional: STREAM_ADDITIONAL_SCHEMA,
      }),
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
    editEnrollment: {
      label: '✏️ Набор',
      description:
        'Правка даты и времени старта и кодового слова потока; только пока идёт набор.',
      hint: 'Старт и кодовое слово — до старта потока',
      uc: EditStreamUcDef,
      input: v.object({
        startDate: v.optional(STREAM_START_SCHEMA),
        enrollmentKey: STREAM_KEY_EDIT_SCHEMA,
      }),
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
