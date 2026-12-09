import type { StreamView } from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import * as v from 'valibot';
import { StudyOutcomeVo } from './study-data';

/** Потоков-строк в окне «Менторство»; остальные — числом «ещё N». */
export const MENTORING_ROWS_SHOWN = 5;

/** Статусы потока — значения домена в порядке жизни потока. */
export const MENTORING_STATUSES = [
  'enrollment',
  'active',
  'completed',
  'archived',
] as const satisfies readonly StreamView['status'][];

/** Статус потока ментора. */
const StreamStatusVo = v.pipe(
  v.picklist(MENTORING_STATUSES),
  v.description('Статус потока как есть'),
);

/** Корзина исходов: участников с одним исходом «статус + причина». */
export const OutcomeBucketVo = v.object({
  ...StudyOutcomeVo.entries,
  count: F.int('Участников с этим исходом'),
});

/** Корзина исходов участников. */
export type OutcomeBucketVo = v.InferOutput<typeof OutcomeBucketVo>;

/** Сколько потоков ментора в одном статусе. */
export const StatusCountVo = v.object({
  status: StreamStatusVo,
  count: F.int('Потоков в этом статусе'),
});

/** Число потоков по статусу. */
export type StatusCountVo = v.InferOutput<typeof StatusCountVo>;

/** Поток ментора: даты, число участников и корзины их исходов. */
export const MentoringRowVo = v.object({
  title: v.pipe(v.string(), v.description('Название потока')),
  status: StreamStatusVo,
  startDate: F.timestamp('начала потока'),
  completedAt: v.pipe(
    v.optional(F.timestamp('завершения потока')),
    v.description('Завершение потока; не завершён — нет'),
  ),
  students: F.int('Участников потока'),
  outcomes: v.pipe(
    v.array(OutcomeBucketVo),
    v.description('Исходы участников; нулевые не отдаются'),
  ),
});

/** Поток ментора в окне «Менторство». */
export type MentoringRowVo = v.InferOutput<typeof MentoringRowVo>;
