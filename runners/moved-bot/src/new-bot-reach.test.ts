import { describe, expect, test } from 'bun:test';
import { NewBotReach } from './new-bot-reach';

const SINCE = Date.parse('2026-12-12T12:24:59Z');

const user = (uuid: string, directChannel?: string) => ({
  uuid,
  ...(directChannel !== undefined ? { directChannel } : {}),
});

const actedAs = (subjectId: string, at = SINCE + 1000) => ({
  at,
  caller: { kind: 'user', subjectId },
  trace: { cause: { kind: 'request' }, channel: { name: 'dmg-ui-dialog' } },
});

describe('NewBotReach — кому «написать не сможет» после переезда', () => {
  test('не действовал в новом боте — к отметке, действовал — нет', () => {
    const reach = new NewBotReach({
      users: [user('silent'), user('opened', 'open')],
      operations: [actedAs('opened')],
      since: SINCE,
    });

    expect(reach.unreached()).toEqual(['silent']);
  });

  test('признак `open` от старого бота не спасает: не действовал после выкатки — к отметке', () => {
    const reach = new NewBotReach({
      users: [user('old-open', 'open')],
      operations: [actedAs('old-open', SINCE - 1)],
      since: SINCE,
    });

    expect(reach.unreached()).toEqual(['old-open']);
  });

  test('не нажатие человека — не след: от системы или заместителя, по событию, из скрипта (в т. ч. запись самой миграции)', () => {
    const pressed = actedAs('x');
    const reach = new NewBotReach({
      users: [
        user('notified'),
        user('delegated'),
        user('by-event'),
        user('by-script'),
      ],
      operations: [
        { ...pressed, caller: { kind: 'system', subjectId: 'notified' } },
        { ...pressed, caller: { kind: 'delegate', subjectId: 'delegated' } },
        { ...actedAs('by-event'), trace: { cause: { kind: 'event' } } },
        {
          ...actedAs('by-script'),
          trace: { cause: { kind: 'request' }, channel: { name: 'cli' } },
        },
      ],
      since: SINCE,
    });

    expect(reach.unreached()).toEqual([
      'notified',
      'delegated',
      'by-event',
      'by-script',
    ]);
  });

  test('граница: вызов ровно в момент выкатки — след, на миллисекунду раньше — нет', () => {
    const reach = new NewBotReach({
      users: [user('at-start'), user('before')],
      operations: [actedAs('at-start', SINCE), actedAs('before', SINCE - 1)],
      since: SINCE,
    });

    expect(reach.unreached()).toEqual(['before']);
  });

  test('уже «написать не сможет» — не трогаем', () => {
    const reach = new NewBotReach({
      users: [user('blocked', 'blocked'), user('silent')],
      operations: [],
      since: SINCE,
    });

    expect(reach.unreached()).toEqual(['silent']);
  });

  test('сводка — разбиение: уже «написать не сможет», действовали, получат признак', () => {
    const reach = new NewBotReach({
      users: [
        user('opened'),
        user('blocked-opened', 'blocked'),
        user('blocked', 'blocked'),
        user('silent', 'open'),
        user('silent-2'),
      ],
      operations: [
        actedAs('opened'),
        actedAs('blocked-opened'),
        actedAs('ghost'),
      ],
      since: SINCE,
    });

    expect(reach.counts()).toEqual({
      total: 5,
      reached: 1,
      blocked: 2,
      marked: 2,
    });
  });
});
