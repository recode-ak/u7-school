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
