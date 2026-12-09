import { describe, expect, test } from 'bun:test';
import type { PersonVo } from '@u7-scl/ui';
import { Availability } from 'dmg-ui';
import { DirectChannelGate } from './direct-channel-gate';
import { OWNER } from './profile-world.test-kit';

// Достижим ли адресат: решает домен, форма только показывает. `blocked` —
// действие отключено с причиной, где есть имя; `open` и неизвестный признак
// (старые записи, гости) — доступно.

const NAME = 'Марина Иванова';

const personWith = (
  directChannel: 'open' | 'blocked' | undefined,
): PersonVo => ({
  uuid: OWNER,
  name: NAME,
  nameSource: 'given',
  ...(directChannel === undefined ? {} : { directChannel }),
});

describe('доступность «Написать»', () => {
  test.each([
    ['open', 'open'],
    ['признака нет', undefined],
  ] as const)('%s — доступно', (_title, directChannel) => {
    const gate = DirectChannelGate.of(personWith(directChannel));

    expect(gate.availability()).toEqual(Availability.yes());
  });

  test('blocked — отключено, причина называет человека', () => {
    const availability = DirectChannelGate.of(
      personWith('blocked'),
    ).availability();

    expect(availability.kind).toBe('disabled');
    expect(availability.kind === 'disabled' && availability.text).toContain(
      NAME,
    );
  });
});
