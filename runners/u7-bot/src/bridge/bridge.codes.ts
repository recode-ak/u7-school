// Якоря мостов и коды, которыми пользуются чужие контроллеры и прикладной
// `U7BotUiApp`. Только строки, без импортов набора UI: контроллеры старого
// механизма не зависят от описания UI и от `bridge.const.ts`.
//
// Коды читают и мост-контроллеры старого механизма, и `U7BotUiApp` — делегат
// `app:*` и `/cancel` без экрана-ответа в `school:bridge:menu`.
import type { MentorGoal } from './mentor-bridge-controller.types';
import type { StreamGoal } from './stream-bridge-controller.types';

/**
 * Путь якоря моста `stream`: по нему старая сессия отдаёт апдейт беседе, а
 * беседа открывает экран цели.
 */
export const STREAM_BRIDGE_ANCHOR = {
  /** Карточка потока. */
  card: (streamId: string): string => `stream:bridge:card:${streamId}`,
  /** Программа потока — её верхний уровень. */
  program: (streamId: string): string => `stream:bridge:program:${streamId}`,
  /** Детали потока. */
  details: (streamId: string): string => `stream:bridge:details:${streamId}`,
  /** Якорь с любой целью моста: каталог, запись, снятие. */
  to: (goal: StreamGoal): string => `stream:bridge:${goal}`,
} as const;

/**
 * Путь якоря моста `mentor`: цель — что открыть беседе; по пути старая сессия
 * отдаёт апдейт беседе. Строки якоря без импортов набора UI — их собирают мост
 * `mentor` и мост `stream`, который отдаёт этому якорю студентов потока и
 * прогресс записи.
 */
export const MENTOR_BRIDGE_ANCHOR = {
  /** Якорь с любой целью моста: список с фильтром, студенты потока, прогресс записи. */
  to: (goal: MentorGoal): string => `mentor:bridge:${goal}`,
} as const;

/**
 * Код моста `school`, который отдаёт человека меню беседы: передача без
 * адреса (вход `start`). Им пользуется прикладной `U7BotUiApp` для кодов
 * `app:main-menu`, `app:help` и `/cancel` без экрана-ответа.
 */
export const SCHOOL_BRIDGE_ANCHOR = {
  menu: 'school:bridge:menu',
} as const;
