// Коды прошлых сообщений, которые строят чужие контроллеры. Только строки,
// без импортов набора UI: контроллеры старого механизма не зависят от
// описания UI и от `bridge.const.ts`.

/** Коды мост-контроллера `stream`; формат прежний — прошлые сообщения несут тот же код. */
export const STREAM_CODES = {
  /** Строка потока в списках ментора и «Назад к потоку» мониторинга → карточка потока. */
  card: (streamId: string): string => `stream:view-stream:view:${streamId}`,
  /** Программа потока (менторская карточка прошлых сообщений). */
  program: (streamId: string): string =>
    `stream:view-stream:program:${streamId}`,
  /** Детали потока (менторская карточка прошлых сообщений). */
  details: (streamId: string): string =>
    `stream:view-stream:details:${streamId}`,
} as const;
