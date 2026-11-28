import * as v from 'valibot';

/**
 * Имя вступившего в группу студентов. Профиль заводит регистрация гостя
 * (`TelegramGuests`); профиля нет — поля нет, и представление пишет текст без
 * имени. Ник — отдельное поле: он тоже необязателен.
 */
export const OutsiderName = v.optional(
  v.pipe(
    v.string(),
    v.description('Имя вступившего; профиль не заведён — поля нет'),
  ),
);

/** Ник вступившего (`@username`): нет в профиле — поля нет, скобок в тексте нет. */
export const OutsiderNick = v.optional(
  v.pipe(
    v.string(),
    v.description('Ник вступившего; нет в профиле — поля нет'),
  ),
);

/** Ник вступившего в примерах: проверка длины сообщения (CH-01). */
export const LONG_NICK = 'askar_zhumabaev_uralsk_school_2026';

/** Имя со спецсимволами MarkdownV2 (`_`, `*`, `[`, `]`) — проверка экранирования. */
export const MARKDOWN_NAME = 'Иван_Петров*Студентов[1]';

/** Ник со спецсимволом MarkdownV2 (`_`) — проверка экранирования. */
export const MARKDOWN_NICK = 'ivan_petrov_student';

/** Имя и ник вступившего в примерах уведомлений группы студентов. */
export const STUDENT_GROUP_EXAMPLE = {
  name: 'Аскар Жумабаев',
  nick: 'askar_zh',
} as const;
