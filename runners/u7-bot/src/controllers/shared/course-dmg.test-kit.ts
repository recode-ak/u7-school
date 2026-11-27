/**
 * Набор для тестов UI над модулем `course`: мок `appApi.dispatch` с
 * модулями `course`, `wish` и `user`, готовые отказы `moduleNotFound`,
 * `stepNotFound`. Механика `Refusal`/`refuse` — `uc-dispatch.test-kit`.
 */
import {
  CourseModuleDef,
  ModuleErrors,
  StepErrors,
} from '@u7-scl/domain/course/contract';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { WishModuleDef } from '@u7-scl/domain/wish/contract';
import {
  dispatchOver,
  type Refusal,
  refuse,
  type UcAnswers,
} from './uc-dispatch.test-kit';

export { type Refusal, refuse };

/** Мок `appApi.dispatch`: модули `course`, `wish` и `user` (профили), если не указано иное. */
export function dmgDispatch(
  answers: UcAnswers,
  modules: readonly unknown[] = [CourseModuleDef, WishModuleDef, UserModuleDef],
) {
  return dispatchOver(answers, modules);
}

/** Отказ «модуль не найден» — как у `getModule`, `getModuleSnapshot`, `getStep`. */
export const moduleNotFound = (moduleId = 'm-missing') =>
  refuse(
    ModuleErrors.NOT_FOUND.code,
    'not_found',
    { moduleId },
    'Модуль не найден',
  );

/** Отказ «шаг не найден» — как у `getStep`. */
export const stepNotFound = (stepId = 's-missing') =>
  refuse(StepErrors.NOT_FOUND.code, 'not_found', { stepId }, 'Шаг не найден');
