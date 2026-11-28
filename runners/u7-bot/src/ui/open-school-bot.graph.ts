/**
 * Поставщики графа UI платформы: набор `openSchoolUi`, приложение
 * `openSchoolBot` в беседе Telegram и правила Telegram. Вход графа — описание
 * и файлы оболочки без реестров (ARC-16): лимиты примеров (CH-01) меряет
 * `open-school-bot-views.test.ts`, не граф.
 */
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import type { GraphProvider } from 'dmg-core/graph';
import { type ChatEntryPointSpec, ChatGraphProvider } from 'dmg-ui/chat-ui';
import { UiGraphProvider } from 'dmg-ui/graph';
import { TELEGRAM_CAPABILITIES, TelegramGraphProvider } from 'dmg-ui/tg-bot';
import {
  OPEN_SCHOOL_BOT_ENTRY_POINTS,
  OPEN_SCHOOL_CHANNELS,
} from './open-school-bot.const';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';
import { OPEN_SCHOOL_COMMUNITIES } from './open-school-communities.community';

/** Сборка поставщиков; точки входа подменяет сцена правил в тестах. */
type OpenSchoolBotGraphSpec = {
  readonly entryPoints?: readonly ChatEntryPointSpec[];
};

/** Поставщики графа UI платформы для входа графа и `arch:check`. */
export class OpenSchoolBotGraph {
  private constructor() {}

  /** Ядро UI (со слоями фронта), общая часть мессенджеров (с сообществами школы и группы студентов) и Telegram. */
  static providers({
    entryPoints = OPEN_SCHOOL_BOT_ENTRY_POINTS,
  }: OpenSchoolBotGraphSpec = {}): GraphProvider[] {
    return [
      new UiGraphProvider({
        set: OpenSchoolUiSetDef,
        apps: [OpenSchoolBotUiAppDef],
        channels: OPEN_SCHOOL_CHANNELS,
      }),
      new ChatGraphProvider({
        apps: [
          {
            app: OpenSchoolBotUiAppDef,
            capabilities: TELEGRAM_CAPABILITIES,
            entryPoints,
            community: OPEN_SCHOOL_COMMUNITIES,
          },
        ],
      }),
      new TelegramGraphProvider(),
    ];
  }
}
