import { describe, expect, test } from 'bun:test';
import { MemoryLogger } from 'dmg-core/testing';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import { Bot } from 'grammy';
import type { Update, UserFromGetMe } from 'grammy/types';
import type { BotContext } from '../context';
import type { BotTransport } from '../infra/bot-transport';
import type { TransitionBridgeInstallSpec } from './bridge.types';
import { TransitionBridge } from './transition-bridge';

// `TransitionBridge.install`: диспетчер встаёт в бота раньше маршрутов старого
// механизма. Ветки — подставные, всё, что они приняли, — в журнале.

const CHAT = 1001;
const COMMUNITY = '-100999';
const BOT_INFO: UserFromGetMe = {
  id: 7_350_009_000,
  is_bot: true,
  first_name: 'Open School',
  username: 'open_school_test_bot',
  can_join_groups: true,
  can_read_all_group_messages: false,
  supports_inline_queries: false,
  can_connect_to_business: false,
  has_main_web_app: false,
  has_topics_enabled: false,
  allows_users_to_create_topics: false,
};

type DevPanel = NonNullable<TransitionBridgeInstallSpec['devPanel']>;

/** Бот grammy с установленным мостом и подставными ветками. */
function rig(devPanel?: DevPanel) {
  const journal: string[] = [];
  const received: unknown[] = [];
  const transport = {
    dialogOf: () => undefined,
    open: async () => {
      journal.push('open');
    },
    handleCallback: async () => {
      journal.push('handleCallback');
    },
    handleMessage: async () => {
      journal.push('handleMessage');
    },
    handleChatMember: async () => {
      journal.push('handleChatMember');
    },
    handleMyChatMember: async () => {
      journal.push('handleMyChatMember');
    },
  } as unknown as BotTransport;
  const openSchool = {
    receive: async (update: unknown) => {
      received.push(update);
      journal.push('openSchool.receive');
    },
    enter: async () => {
      journal.push('openSchool.enter');
    },
    open: async () => {
      journal.push('openSchool.open');
    },
  };
  const bot = new Bot<BotContext>('1:TEST', { botInfo: BOT_INFO });
  bot.api.config.use(async () => ({ ok: true, result: true }) as never);
  new TransitionBridge().install(bot, {
    legacy: transport,
    openSchool,
    communityChat: COMMUNITY,
    logger: new MemoryLogger(),
    ...(devPanel ? { devPanel } : {}),
  });
  const updates = new TestUpdates();
  const handle = (update: unknown) => bot.handleUpdate(update as Update);
  return { journal, received, updates, handle };
}

describe('TransitionBridge.install', () => {
  test('нажатие без двоеточия — беседе, затем у старого якорь hold; прочих ветвей старого нет', async () => {
    const { journal, updates, handle } = rig();

    await handle(updates.press(CHAT, 'ссылка', 10));

    expect(journal).toEqual(['openSchool.receive', 'open']);
  });

  test('нажатие с двоеточием — старому транспорту, беседа не вызвана', async () => {
    const { journal, updates, handle } = rig();

    await handle(updates.press(CHAT, 'school:hub:open', 10));

    expect(journal).toEqual(['handleCallback']);
  });

  test('/start — старому транспорту (handleMessage), беседа не вызвана', async () => {
    const { journal, updates, handle } = rig();

    await handle(updates.text(CHAT, '/start'));

    expect(journal).toEqual(['handleMessage']);
  });

  test('dev: беседе приходит подменённая копия, перехватчик команд установлен один раз', async () => {
    let interceptors = 0;
    const devPanel: DevPanel = {
      installCommandInterceptor: () => {
        interceptors += 1;
      },
      substitute: (update) => ({ ...(update as object), substituted: true }),
    };
    const { received, updates, handle } = rig(devPanel);

    await handle(updates.press(CHAT, 'ссылка', 10));

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ substituted: true });
    expect(interceptors).toBe(1);
  });
});
