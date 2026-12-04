import { PeerReviewModuleDef } from '@u7-scl/domain/peer-review/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import {
  dispatchOver,
  Refusal,
  refuse,
  type UcAnswers,
} from './uc-dispatch.test-kit';

export { Refusal, refuse, type UcAnswers };

/** Мок `appApi.dispatch` модулей `stream`, `peer-review` и `user` (по умолчанию). */
export function dmgDispatch(
  answers: UcAnswers,
  modules: readonly unknown[] = [
    StreamModuleDef,
    PeerReviewModuleDef,
    UserModuleDef,
  ],
) {
  return dispatchOver(answers, modules);
}

/** Отказ «поток не найден» — как у `getStream` модуля потоков. */
export const streamNotFound = () =>
  refuse('STREAM_NOT_FOUND', 'not_found', {}, 'Поток не найден');

const streamViewBase = (overrides: Record<string, unknown> = {}) => ({
  uuid: '11111111-1111-4111-8111-111111111111',
  schoolId: 'school-1',
  title: 'Поток «JS Core — Поток 2»',
  description: 'Базовый поток по fullstack JS',
  status: 'enrollment',
  startDay: '2026-10-01',
  startTime: '19:00 (UTC+5)',
  startDate: Date.parse('2026-10-01T10:00:00.000Z'),
  mentorId: 'm1-m1-m1',
  moduleId: 'mod-1',
  contentSnapshot: [],
  requiresEnrollmentKey: false,
  canManage: false,
  canEditDescription: false,
  canEditEnrollment: false,
  createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
  updatedAt: Date.parse('2026-01-01T00:00:00.000Z'),
  version: 0,
  ...overrides,
});

/**
 * Ответ `getStream` по умолчанию: поток в наборе без кодового слова, управлять
 * и править им нельзя. Признаки переходов считаются как в UC: `canX` =
 * `canManage` и переход допустим по статусу. Право правки — в `overrides`.
 */
export const streamView = (overrides: Record<string, unknown> = {}) => {
  const base = streamViewBase(overrides);
  const manage = base.canManage === true;
  return {
    canActivate: manage && base.status === 'enrollment',
    canComplete: manage && base.status === 'active',
    canArchive: manage && base.status === 'completed',
    isEnrolling: base.status === 'enrollment',
    ...base,
  };
};
