import { describe, expect, test } from 'bun:test';
import { userActor } from '../../core/user-actor.test-kit';
import type { CommandReaction, CommandUpdate } from '../../legacy-ui';
import { AppController } from './app-controller';

const SCHOOL_URL = 'https://t.me/u7_school_group';

const actor = userActor({
  uuid: '11111111-1111-4111-8111-aaaaaaaab005',
  name: 'Гость',
  telegramId: 123,
  roles: ['GUEST'],
});

function makeCtrl(adminIds: number[] = []): AppController {
  return new AppController(SCHOOL_URL, adminIds);
}

function makeCommand(
  command: string,
  args = '',
  telegramId = 123,
): CommandUpdate {
  return { type: 'command', command, args, telegramId };
}

describe('AppController — menuButtons', () => {
  test('кнопка Помощь (callback, 100) — префиксована контроллером', async () => {
    const ctrl = makeCtrl();

    const buttons = await ctrl.menuButtons(actor);

    expect(buttons).toHaveLength(1);
    expect(buttons[0]!.text).toBe('❓ Помощь');
    expect(buttons[0]!.kind).toBe('callback');
    expect(buttons[0]!.priority).toBe(100);
    expect((buttons[0]! as { action?: string }).action).toBe('app:help');
  });
});

describe('AppController — handleCommand: прочее', () => {
  test('прочая команда → super: pass', async () => {
    const ctrl = makeCtrl();

    const reaction: CommandReaction = await ctrl.handleCommand(
      makeCommand('help'),
      actor,
      { dialog: { path: 'app/menu', seq: 1 } },
    );

    expect(reaction).toEqual({ reaction: 'pass' });
  });
});

describe('AppController — handleCallback', () => {
  test('неизвестный префикс → экран неизвестной команды', async () => {
    const ctrl = makeCtrl();
    ctrl.init({
      appApi: {} as never,
      eventBus: {} as never,
      actorResolver: async () => actor,
    } as never);

    const response = await ctrl.handleCallback('zzz:act', actor, {
      dialog: { path: 'app/menu', seq: 1 },
    });

    expect(String(response.screen?.text)).toContain('Неизвестная');
  });
});
