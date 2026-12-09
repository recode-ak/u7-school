import type { UserAr } from '@u7-scl/domain/user/contract';
import type { ReadonlyAr } from 'dmg-core';

/**
 * Субъект экрана «Главное меню»: роли для двери «Менторинг», имя для
 * приветствия и вопрос «имя временное?»; в контексте канала — `subject`.
 */
export type HomeSubject = Pick<
  ReadonlyAr<UserAr>,
  'isSchoolMentor' | 'isAdmin' | 'isNameDefault' | 'view'
>;
