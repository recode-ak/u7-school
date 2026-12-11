import { GroupJoinRequestStatus } from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import * as v from 'valibot';
import { PersonVo } from '../../profile/shared/person-data';

/**
 * Имя человека группы студентов (подавший заявку, вошедший без основания).
 * Профиль заводит регистрация гостя (`TelegramGuests`); профиля нет — поля
 * нет, и представление пишет текст без имени. Ник — отдельное поле: он тоже
 * необязателен.
 */
export const GroupMemberName = v.optional(
  v.pipe(
    v.string(),
    v.description('Имя человека; профиль не заведён — поля нет'),
  ),
);

/** Ник человека (`@username`): нет в профиле — поля нет, скобок в тексте нет. */
export const GroupMemberNick = v.optional(
  v.pipe(v.string(), v.description('Ник человека; нет в профиле — поля нет')),
);

/** Поля данных экрана заявки в группу студентов. */
export const GroupRequestFields = {
  applicant: v.pipe(
    v.optional(PersonVo),
    v.description('Подавший заявку; профиль не найден — поля нет'),
  ),
  requestedAt: F.timestamp('подачи заявки'),
  status: GroupJoinRequestStatus,
  decisionLabel: v.optional(
    v.pipe(
      v.string(),
      v.description('Строка итога решённой заявки; ждёт решения — поля нет'),
    ),
  ),
  directClosed: v.pipe(
    v.boolean(),
    v.description(
      'Личный чат подавшего с ботом закрыт — бот не сможет ему написать',
    ),
  ),
};

/** Строка списка «Участников без основания». */
export const GroupOutsiderRow = v.object({
  participantId: F.uuid('участника группы'),
  label: v.pipe(
    v.string(),
    v.description('Готовая подпись кнопки строки «🚪 Исключить: <имя>»'),
  ),
  name: GroupMemberName,
  nick: GroupMemberNick,
  since: F.timestamp('входа в группу'),
});

/** Строка «Оставить» списка «Участников без основания»: те же люди, что в `GroupOutsiderRow`. */
export const GroupOutsiderKeepRow = v.object({
  participantId: F.uuid('участника группы'),
  label: v.pipe(
    v.string(),
    v.description('Готовая подпись кнопки строки «✅ Оставить: <имя>»'),
  ),
});

/** Строки итога решённой заявки: их ставит код экрана по статусу. */
export const GROUP_REQUEST_TEXTS = {
  approved: '✅ Заявка принята: человек в группе студентов.',
  declined: '❌ Заявка отклонена: в группу человек не войдёт.',
} as const;

/**
 * Слово организатора при отказе — правка смысла поля `note` для экранов, где
 * организатор отклоняет заявку: экран заявки и карточка «Моих задач». Шаг поля
 * — он же подтверждение: подсказка говорит, что получит человек, «След.»
 * отклоняет без слова.
 */
export const GROUP_DECLINE_NOTE = {
  label: '📝 Слово организатора — необязательно',
  hint: 'Бот напишет человеку: заявку не приняли, группа — для студентов, менторов и организаторов школы, и где посмотреть школу без группы. Твоё слово он увидит под причиной. Нечего добавить — жми «След.»: заявка отклонится.',
} as const;

/**
 * Подтверждения решения об участнике без основания — одни на экраны, где
 * организатор решает: «Участники без основания» и карточка «Моих задач».
 */
export const GROUP_OUTSIDER_CONFIRM = {
  exclude: {
    label: 'Исключить участника из группы студентов школы?',
    description:
      'Человек выйдет из группы студентов школы. Вернуться он сможет по ссылке с заявкой.',
  },
  keep: {
    label: 'Оставить в группе студентов школы?',
    description: 'Больше спрашивать о нём не буду.',
  },
} as const;

/** Ник в примерах: проверка длины сообщения (CH-01). */
export const LONG_NICK = 'askar_zhumabaev_uralsk_school_2026';

/** Имя со спецсимволами MarkdownV2 (`_`, `*`, `[`, `]`) — проверка экранирования. */
export const MARKDOWN_NAME = 'Иван_Петров*Студентов[1]';

/** Ник со спецсимволом MarkdownV2 (`_`) — проверка экранирования. */
export const MARKDOWN_NICK = 'ivan_petrov_student';

/** Имя и ник человека в примерах уведомлений и экранов группы студентов. */
export const STUDENT_GROUP_EXAMPLE = {
  name: 'Аскар Жумабаев',
  nick: 'askar_zh',
} as const;

/** Участники и моменты в примерах (UTC): 02.12.2026 09:35 и 03.12.2026 04:10. */
export const GROUP_EXAMPLE_IDS = {
  participant: '00000000-0000-4000-8000-0000000f0001',
  second: '00000000-0000-4000-8000-0000000f0002',
} as const;
export const GROUP_EXAMPLE_AT = {
  first: Date.UTC(2026, 11, 2, 9, 35),
  second: Date.UTC(2026, 11, 3, 4, 10),
} as const;
