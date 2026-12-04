import type { GROUP_SETUP_PROBLEMS } from './group-setup.const';

/** Проблема настройки группы студентов. */
export type GroupSetupProblem = (typeof GROUP_SETUP_PROBLEMS)[number];

/** Вход создания записи: id выводит прикладной слой (ARC-02). */
export type CreateGroupSetup = {
  readonly uuid: string;
};

/** Итог проверки: `problems` — есть что поправить (событие), `fine` — всё в порядке. */
export type GroupSetupOutcome = 'problems' | 'fine';
