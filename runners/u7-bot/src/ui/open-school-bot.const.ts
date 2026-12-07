import type {
  ChatEntryPointSpec,
  ConversationTextOverrides,
} from 'dmg-ui/chat-ui';
import type { UiChannelSpec } from 'dmg-ui/graph';

/**
 * Каналы проекта для слоёв фронта (D-UI-117): представления школы — общие
 * представления мессенджера `chat`; Telegram даёт оболочка раннера, своих
 * перекрытий у канала нет.
 */
export const OPEN_SCHOOL_CHANNELS: readonly UiChannelSpec[] = [
  { name: 'chat' },
];

/**
 * Точки входа `openSchoolBot` — один массив для графа и приёма апдейтов
 * (`TelegramUpdates`, TG-05). Граф показывает «/start → меню» этой сборки,
 * а в боте `/start` без параметра принимает прежний механизм: долг моста
 * перехода. Ссылки `t.me/<бот>?start=<ключ>`: `courses` — каталог, `newStream` —
 * мастер нового потока, `study` — хаб «Моя учёба»; команда `/study` открывает
 * тот же хаб без ссылки. Точек `menu` нет — меню публикует раннер.
 */
export const OPEN_SCHOOL_BOT_ENTRY_POINTS: readonly ChatEntryPointSpec[] = [
  { entry: 'start', via: 'command', key: 'start' },
  { entry: 'courses', via: 'link', key: 'courses' },
  { entry: 'newStream', via: 'link', key: 'newStream' },
  { entry: 'study', via: 'link', key: 'study' },
  { entry: 'study', via: 'command', key: 'study' },
];

/** Язык представлений беседы. */
export const OPEN_SCHOOL_BOT_LOCALE = 'ru-RU';

/** Каталог снимков бесед относительно каталога данных (`DB_DIR`). */
export const OPEN_SCHOOL_BOT_CONVERSATIONS = 'conversations/open-school-bot';

/** Каталог ссылок на экраны относительно каталога данных (`DB_DIR`): файл на код. */
export const OPEN_SCHOOL_BOT_LINKS = 'links/open-school-bot';

/** Имя гостя, когда Telegram не дал пригодного (`first_name` пуст или из пробелов). */
export const TELEGRAM_GUEST_DEFAULT_NAME = 'друг';

/** Ответ на кнопку ушедшего экрана: `/start` открывает главное меню старого механизма. */
const STALE_BUTTON =
  'Эта кнопка устарела. Наберите /start — откроется главное меню.';

/** Тексты беседы, которые приложение заменяет (D-UI-92 пакета). */
export const OPEN_SCHOOL_BOT_TEXTS: ConversationTextOverrides = {
  closed: STALE_BUTTON,
  unknownRef: STALE_BUTTON,
};
