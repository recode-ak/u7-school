// Коды прошлых сообщений, которые строят чужие контроллеры. Только строки,
// без импортов набора UI: контроллеры старого механизма не зависят от
// описания UI и от `bridge.const.ts`.
import type { StreamGoal } from './stream-bridge-controller.types';

/** Коды мост-контроллера `stream`; формат прежний — прошлые сообщения несут тот же код. */
export const STREAM_CODES = {
  /** Кнопка «➕ Создать поток» подменю ментора → выбор модуля мастера. */
  create: 'stream:create-stream:start',
  /** Строка потока в списках ментора и «Назад к потоку» мониторинга → карточка потока. */
  card: (streamId: string): string => `stream:view-stream:view:${streamId}`,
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
