import type { WishAr } from '@u7-scl/domain/wish/contract';
import type { CourseWishScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';

/** Запись желания в выходе `listUserWishes` — то, из чего агрегат восстанавливается на клиенте. */
export type WishRecord = Parameters<typeof WishAr.restore>[0];

/** Цель желания: курс или модуль. */
export type WishTarget =
  | { readonly kind: 'course'; readonly courseId: string }
  | { readonly kind: 'module'; readonly moduleId: string };

/** Данные желания на цель — часть данных экрана без названия; у экрана модуля та же форма. */
export type TargetWishData = Omit<DataOf<typeof CourseWishScreenDef>, 'title'>;

/** Субъект экранов желания: тот, чьи желания читаются; в контексте канала — `subject`. */
export type CoursesSubject = { readonly uuid: string };
