/** Вход создания круга: id выводит прикладной слой, домен его не вычисляет (ARC-02). */
export type CreateGroupReview = {
  readonly uuid: string;
};

/**
 * Итог вопроса организаторам: `requested` — круг отметил новый вопрос
 * (версия, `updatedAt` и метка выросли), `unchanged` — спрашивать некого.
 */
export type GroupReviewOutcome = 'requested' | 'unchanged';
