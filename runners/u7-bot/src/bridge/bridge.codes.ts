// Коды прошлых сообщений, которые строят чужие контроллеры, и якоря мостов,
// которыми чужие контроллеры пользуются. Только строки, без импортов набора
// UI: контроллеры старого механизма не зависят от описания UI и от
// `bridge.const.ts`.
import type { MentorGoal } from './mentor-bridge-controller.types';
import type { StreamGoal } from './stream-bridge-controller.types';

/** Коды мост-контроллера `mentor`: кнопка меню и цель экранов менторинга из прошлых сообщений. */
export const MENTOR_CODES = {
  /** Кнопка меню «🛠️ Менторинг» — код прежнего списка потоков ментора. */
  streams: 'mentor:my-streams:list',
} as const;

/**
 * Коды мост-контроллера `learning`: кнопка меню и запасная цель экранов, с
 * которых уход в старый механизм ведёт в учёбу.
 */
export const LEARNING_CODES = {
  /**
   * Код кнопки меню «🎓 Моя учёба» из прошлых сообщений: она же выход `study`
   * экрана «Вы записаны» и «❌ Остаться» прежнего подтверждения ухода.
   */
  hub: 'learning:hub:my-study',
} as const;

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
