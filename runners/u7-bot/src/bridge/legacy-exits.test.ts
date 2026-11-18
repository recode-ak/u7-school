import { describe, expect, test } from 'bun:test';
import {
  OpenSchoolUiSetDef,
  SchoolHubScreenDef,
  SchoolReviewsScreenDef,
} from '@u7-scl/ui';
import { testTrace } from 'dmg-core/testing';
import { UiIds } from 'dmg-ui';
import type { ConversationExits } from 'dmg-ui/chat-ui';
import { Handoffs } from './handoffs';
import { LegacyExits } from './legacy-exits';

// Приёмник выходов беседы: известный выход хаба — передача «в старое»
// с кодом экрана старого механизма, прочее — отказ без передачи.

const PEER = '1001';
const ids = new UiIds(OpenSchoolUiSetDef);
const HUB = ids.screen(SchoolHubScreenDef);

/** Приёмник через порт беседы: так его зовёт пакет. */
const exitsOf = (handoffs: Handoffs): ConversationExits =>
  new LegacyExits(handoffs);

const exitOf = (screen: string, exit: string) => ({
  peer: PEER,
  person: '11111111-1111-4111-8111-111111111111',
  screen,
  exit,
});

describe('LegacyExits', () => {
  test('хаб → «streams»: принят, собеседнику передача в каталог потоков', async () => {
    const handoffs = new Handoffs();

    const accepted = await exitsOf(handoffs).accept(
      exitOf(HUB, 'streams'),
      testTrace(),
    );

    expect(accepted).toBe(true);
    expect(handoffs.take(PEER)).toEqual({
      to: 'legacy',
      code: 'stream:catalog:list',
    });
  });

  test('хаб → «mainMenu»: принят, собеседнику передача в главное меню', async () => {
    const handoffs = new Handoffs();

    const accepted = await exitsOf(handoffs).accept(
      exitOf(HUB, 'mainMenu'),
      testTrace(),
    );

    expect(accepted).toBe(true);
    expect(handoffs.take(PEER)).toEqual({
      to: 'legacy',
      code: 'app:main-menu',
    });
  });

  test('чужой экран или неизвестный выход: не принят, передачи нет', async () => {
    const handoffs = new Handoffs();
    const exits = exitsOf(handoffs);

    const answers = [
      await exits.accept(
        exitOf(ids.screen(SchoolReviewsScreenDef), 'streams'),
        testTrace(),
      ),
      await exits.accept(exitOf(HUB, 'info'), testTrace()),
    ];

    expect(answers).toEqual([false, false]);
    expect(handoffs.take(PEER)).toBeUndefined();
  });
});
