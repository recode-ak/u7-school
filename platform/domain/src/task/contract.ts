/**
 * Контракт модуля task (D-45) — вход для остального кода: паспорт модуля,
 * Def внешних операций и схемы их входа и выхода. Ar, DCS/DQS, ArDef и
 * схема entity сюда не входят.
 */

/** Кто: модули-владельцы дел — потоки, анкеты (вход `closeTasks`). Зачем: исход закрытия дела. */
export { TaskOutcome } from './task/task.state';
/** Кто: модули-владельцы дел — реакции потоков (`closeJoinRequestTasks`) и анкет (`closeQuestionnaireTask`). Зачем: дело ушло у всех исполнителей. */
export { CloseTasksUcDef } from './task/uc/close-tasks.uc';
/** Кто: экраны «Мои задачи» и главное меню бота. Зачем: дела, которые ждут меня, по одному. */
export {
  ListMyTasksUcDef,
  type MyTasksPage,
} from './task/uc/list-my-tasks.uc';
/** Кто: модули-владельцы дел — реакции потоков (`openJoinRequestTasks`) и анкет (`openQuestionnaireTask`). Зачем: открыть дело исполнителям. */
export { OpenTasksUcDef } from './task/uc/open-tasks.uc';
/** Кто: задания владельцев — потоков (`syncOrganizerTasks`) и анкет (`syncQuestionnaireTasks`). Зачем: дела без события и дела на момент выпуска — привести задачи вида к тому, что ждёт у владельца. */
export { SyncTasksUcDef } from './task/uc/sync-tasks.uc';
/** Кто: сборка приложения и `dependsOn` других модулей. Зачем: паспорт модуля. */
export { TaskModuleDef } from './task.module';
