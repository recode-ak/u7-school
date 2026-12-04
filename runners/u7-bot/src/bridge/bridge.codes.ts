// Коды прошлых сообщений, которые строят чужие контроллеры. Только строки,
// без импортов набора UI: контроллеры старого механизма не зависят от
// описания UI и от `bridge.const.ts`.
import type { LearningGoal } from './learning-bridge-controller.types';
import type { StreamGoal } from './stream-bridge-controller.types';

/** Коды мост-контроллера `stream`; формат прежний — прошлые сообщения несут тот же код. */
export const STREAM_CODES = {
  /** Кнопка «➕ Создать поток» подменю ментора → выбор модуля мастера. */
  create: 'stream:create-stream:start',
  /** Строка потока в списках ментора и «Назад к потоку» мониторинга → карточка потока. */
  card: (streamId: string): string => `stream:view-stream:view:${streamId}`,
} as const;

/**
 * Коды мост-контроллера `learning`: кнопка меню и запасная цель экранов, с
 * которых уход в старый механизм ведёт в учёбу.
 */
export const LEARNING_CODES = {
  /** Кнопка меню «🎓 Моя учёба» и выход «Остаться» карточки потока → хаб учёбы. */
  hub: 'learning:hub:my-study',
} as const;

/**
 * Путь якоря моста `stream`: по нему старая сессия отдаёт апдейт беседе, а
 * беседа открывает экран цели. Формат — один на мост и на перевод менторских
 * кодов: `bridge.const.ts` второму не годится, он тянет набор UI.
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
 * Путь якоря моста `learning` — тот же формат, что у `stream`: цель адреса
 * экрана учёбы. Карточку и программу потока открывает якорь моста `stream`:
 * его цели уже описаны выше.
 */
export const LEARNING_BRIDGE_ANCHOR = {
  /** Якорь с любой целью моста: хаб, хаб потока, прогресс потока. */
  to: (goal: LearningGoal): string => `learning:bridge:${goal}`,
} as const;
