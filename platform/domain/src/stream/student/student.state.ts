import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';

/** Детали ухода студента: кто инициировал и по какой причине. */
export const AbandonDetailsVo = v.pipe(
  v.object({
    who: F.picklist(['self', 'mentor'], 'инициатора ухода'),
    cause: F.picklist(
      ['voluntary', 'inactivity', 'by_mentor'],
      'причины ухода',
    ),
  }),
  v.description('Детали ухода студента'),
);

/** Детали завершения: пожелание студента о следующем шаге обучения. */
export const CompletionDetailsVo = v.pipe(
  v.object({
    nextPreference: F.picklist(
      ['wants_next', 'wants_repeat', 'undecided'],
      'пожелания о следующем шаге обучения',
    ),
  }),
  v.description('Детали завершения модуля потока'),
);

/**
 * Запись о прохождении шага: выдан или завершён. `completionSource` —
 * шаг зачтён синхронизацией контента (F-80), а не пройден студентом.
 */
export const StepRecordVo = v.pipe(
  v.object({
    stepId: F.uuid('шага'),
    status: F.picklist(['issued', 'completed'], 'статуса прохождения шага'),
    issuedAt: F.timestamp('выдачи шага'),
    completedAt: v.optional(F.timestamp('завершения шага')),
    completionSource: v.optional(
      F.picklist(['content_sync'], 'источника завершения шага'),
    ),
  }),
  v.description('Запись о прохождении шага студентом'),
);

/**
 * Вид уведомления о бездействии: у студента и у ментора независимые цепочки
 * повтора «через 2 дня».
 */
export const StudentNoticeKind = F.picklist(
  ['inactivity_warn_student', 'inactivity_warn_mentor'],
  'вида уведомления о бездействии',
);

/** Маркер отправленного уведомления: вид и время (до минуты). */
export const StudentNoticeVo = v.pipe(
  v.object({
    kind: StudentNoticeKind,
    sentAt: F.timestamp('последней отправки уведомления'),
  }),
  v.description('Маркер отправленного уведомления о бездействии'),
);

/**
 * Решение организатора при пересмотре выпускников: «оставить» или
 * «убрать». Последнее решение одно: новое заменяет предыдущее, «убрано»
 * окончательно для этой записи.
 */
export const AlumniReviewVo = v.pipe(
  v.object({
    decision: F.picklist(['kept', 'removed'], 'решения о выпускнике'),
    at: F.timestamp('принятия решения'),
  }),
  v.description('Решение организатора о выпускнике'),
);

/**
 * Исходы модуля, которые ставит ментор: «Пройден», «Пройден, но не освоен»,
 * «Не пройден». Имя `unfinished` — «не пройден»; `not_advanced` — прежнее
 * значение данных «не прошёл», теперь «пройден, но не освоен» (без миграции).
 */
export const MODULE_OUTCOMES = [
  'advanced',
  'not_advanced',
  'unfinished',
] as const;
export type ModuleOutcome = (typeof MODULE_OUTCOMES)[number];

/**
 * Статусы записи студента — единственный перечень (остальные места
 * выводятся из него): зачислен, учится, ушёл и исходы модуля.
 */
export const STUDENT_STATUSES = [
  'enrolled',
  'active',
  'abandoned',
  ...MODULE_OUTCOMES,
] as const;
export type StudentStatus = (typeof STUDENT_STATUSES)[number];

/**
 * Entity студента (записи на потоке) — единственное место структуры
 * состояния. Записи без полей читаются: нет `updatedAt` → `createdAt`, нет `version` → 0 (D-36).
 */
export const StudentState = v.object({
  ...BaseEntityFields,
  streamId: F.uuid('потока'),
  userId: F.uuid('пользователя'),
  enrolledAt: F.timestamp('зачисления'),
  status: F.picklist(
    STUDENT_STATUSES,
    'Статус студента: зачислен, учится, ушёл или исход модуля (пройден; пройден, но не освоен; не пройден)',
  ),
  abandonDetails: v.optional(AbandonDetailsVo),
  completionDetails: v.optional(CompletionDetailsVo),
  // Момент завершения модуля: от него идёт срок пересмотра выпускника.
  // У старых записей поля нет — срок берётся от `updatedAt`.
  completedAt: v.optional(F.timestamp('завершения модуля')),
  alumniReview: v.optional(AlumniReviewVo),
  currentStepId: F.uuid('текущего шага'),
  steps: v.pipe(v.array(StepRecordVo), v.description('Шаги студента')),
  notices: v.optional(
    v.pipe(
      v.array(StudentNoticeVo),
      v.description('Маркеры уведомлений о бездействии'),
    ),
  ),
});

export type StudentState = v.InferOutput<typeof StudentState>;
export type StepRecord = StudentState['steps'][number];
export type StudentNoticeKind = v.InferOutput<typeof StudentNoticeKind>;
