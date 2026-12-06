// Коды прошлых сообщений, которые строят чужие контроллеры, и якоря мостов,
// которыми чужие контроллеры пользуются. Только строки, без импортов набора
// UI: контроллеры старого механизма не зависят от описания UI и от
// `bridge.const.ts`.
import type { StreamGoal } from './stream-bridge-controller.types';

/** Коды мост-контроллера `stream`; формат прежний — прошлые сообщения несут тот же код. */
export const STREAM_CODES = {
  /** Кнопка «➕ Создать поток» подменю ментора → выбор модуля мастера. */
  create: 'stream:create-stream:start',
  /** Строка потока в списках ментора и «Назад к потоку» мониторинга → карточка потока. */
  card: (streamId: string): string => `stream:view-stream:view:${streamId}`,
} as const;

/**
 * Коды монитора ментора старого механизма: выходы общего экрана прогресса
 * ведут в итог и историю шагов студента, пока их не заменит `mentoring`.
 */
export const MENTOR_MONITOR_CODES = {
  /** «🎯 Итог» ментора: выбор итога по записи студента. */
  complete: (studentId: string): string =>
    `mentor:monitor:complete:${studentId}`,
  /** «📜 История шагов» ментора: история шагов записи студента. */
  history: (studentId: string): string => `mentor:monitor:history:${studentId}`,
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
