import type { UserAr } from '@u7-scl/domain/user/contract';
import type { ReadonlyAr } from 'dmg-core';

/**
 * Субъект экранов модуля `mentoring`: тот, чьи потоки читаются, и носитель
 * ролей школы для прав `StreamPolicy` (форма — `StreamSubject` домена); в
 * контексте канала — `subject`.
 */
export type MentoringSubject = Pick<
  ReadonlyAr<UserAr>,
  'uuid' | 'isSchoolMentor' | 'isSchoolOrganizer' | 'isAdmin'
>;
