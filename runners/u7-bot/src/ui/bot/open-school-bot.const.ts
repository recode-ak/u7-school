import type { ChatEntryPointSpec } from 'dmg-ui/chat-ui';

/**
 * Точки входа `openSchoolBot` — один массив для графа и приёма апдейтов
 * (`TelegramUpdates`, TG-05). Граф показывает «/start → хаб» этой сборки,
 * а в боте `/start` принимает прежний диспетчер: расхождение ведёт долг
 * моста. Точек `menu` нет — меню не публикуется.
 */
export const OPEN_SCHOOL_BOT_ENTRY_POINTS: readonly ChatEntryPointSpec[] = [
  { entry: 'start', via: 'command', key: 'start' },
];

/** Язык представлений беседы. */
export const OPEN_SCHOOL_BOT_LOCALE = 'ru-RU';

/** Каталог снимков бесед относительно каталога данных (`DB_DIR`). */
export const OPEN_SCHOOL_BOT_CONVERSATIONS = 'conversations/open-school-bot';

/** Имя гостя, когда Telegram не дал пригодного (`first_name` пуст или из пробелов). */
export const TELEGRAM_GUEST_DEFAULT_NAME = 'друг';
