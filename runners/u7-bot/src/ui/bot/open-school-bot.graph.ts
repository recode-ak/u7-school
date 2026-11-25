/**
 * Поставщики графа UI платформы: набор `openSchoolUi`, приложение
 * `openSchoolBot` в беседе Telegram и правила Telegram.
 */
import { TEST_SCHOOL } from '@u7-scl/assembly/school';
import { OpenSchoolCodes, OpenSchoolUiSetDef } from '@u7-scl/ui';
import type { GraphProvider } from 'dmg-core/graph';
import {
  type ChatEntryPointSpec,
  ChatExamples,
  ChatGraphProvider,
} from 'dmg-ui/chat-ui';
import { UiGraphProvider } from 'dmg-ui/graph';
import { TELEGRAM_CAPABILITIES, TelegramGraphProvider } from 'dmg-ui/tg-bot';
import { OPEN_SCHOOL_COMMUNITY } from './open-school-bot.community';
import { OPEN_SCHOOL_BOT_ENTRY_POINTS } from './open-school-bot.const';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';
import { openSchoolBotViews } from './open-school-bot.views';

/** Примеры набора для CH-01: собираются до графа, `load` не зовут (D-UI-58). */
const examples = await ChatExamples.collect({
  set: OpenSchoolUiSetDef,
  codes: OpenSchoolCodes.of(TEST_SCHOOL),
});

/** Сборка поставщиков; точки входа подменяет сцена правил в тестах. */
type OpenSchoolBotGraphSpec = {
  readonly entryPoints?: readonly ChatEntryPointSpec[];
};

/** Поставщики графа UI платформы для входа графа и `arch:check`. */
export class OpenSchoolBotGraph {
  private constructor() {}

  /** Ядро UI, общая часть мессенджеров (с сообществом школы) и Telegram. */
  static providers({
    entryPoints = OPEN_SCHOOL_BOT_ENTRY_POINTS,
  }: OpenSchoolBotGraphSpec = {}): GraphProvider[] {
    return [
      new UiGraphProvider({
        set: OpenSchoolUiSetDef,
        apps: [OpenSchoolBotUiAppDef],
      }),
      new ChatGraphProvider({
        apps: [
          {
            app: OpenSchoolBotUiAppDef,
            views: openSchoolBotViews,
            capabilities: TELEGRAM_CAPABILITIES,
            entryPoints,
            community: OPEN_SCHOOL_COMMUNITY,
          },
        ],
        examples,
      }),
      new TelegramGraphProvider(),
    ];
  }
}
