// Коды прошлых сообщений, которые строят чужие контроллеры. Только строки,
// без импортов набора UI: контроллеры старого механизма не зависят от
// описания UI и от `bridge.const.ts`.

/** Коды мост-контроллера `peer-review`; формат прежний — прошлые сообщения несут тот же код. */
export const PEER_REVIEW_CODES = {
  /** Кнопка «💬 Отзывы» карточки потока → отзывы потока. */
  scopeReviews: (streamId: string): string =>
    `peer-review:scope-reviews:view:${streamId}`,
} as const;
