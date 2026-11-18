import { describe, expect, test } from 'bun:test';
import type { DialogState } from '@u7-scl/core/ui';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import { UpdateRoutes } from './update-routes';

// Группа сообщества в правиле «чей апдейт» (Ф7, Р-5, Р-7): три вида апдейта
// участников этой группы — беседе и с ключом очереди `chat.id`. Прочее —
// в `update-routes.test.ts`.

const PERSON = 1001;
const COMMUNITY = -100_123_456_789;
const STREAM_GROUP = -1_002_222_222_222;
const FOREIGN = -1_007_777_777_777;
const ANCHOR: DialogState = { path: 'school/bridge', seq: 3 };

const updates = new TestUpdates();

const routes = (dialog?: DialogState) =>
  new UpdateRoutes(
    { dialogOf: (tgId: number) => (tgId === PERSON ? dialog : undefined) },
    String(COMMUNITY),
  );

describe('UpdateRoutes.owner: группа сообщества', () => {
  test.each([
    ['chat_member: вступил', () => updates.joined(COMMUNITY, PERSON, PERSON)],
    ['chat_member: вышел', () => updates.left(COMMUNITY, PERSON, PERSON)],
    ['my_chat_member: добавили', () => updates.botAdded(COMMUNITY, PERSON)],
    ['my_chat_member: убрали', () => updates.botRemoved(COMMUNITY, PERSON)],
    ['chat_join_request', () => updates.joinRequest(COMMUNITY, PERSON)],
  ])('%s — беседе, в том числе при якоре и без диалога', (_, make) => {
    expect(routes(ANCHOR).owner(make())).toBe('openSchool');
    expect(routes().owner(make())).toBe('openSchool');
  });

  test.each([
    ['группа потока', STREAM_GROUP],
    ['чужая группа', FOREIGN],
  ])('%s — участники, бот и заявка остаются старому', (_, group) => {
    const all = [
      updates.joined(group, PERSON, PERSON),
      updates.left(group, PERSON, PERSON),
      updates.botAdded(group, PERSON),
      updates.botRemoved(group, PERSON),
      updates.joinRequest(group, PERSON),
    ];

    expect(all.map((u) => routes(ANCHOR).owner(u))).toEqual(
      all.map(() => 'legacy'),
    );
  });

  test('текст в группе сообщества — по-прежнему старому', () => {
    expect(
      routes(ANCHOR).owner(updates.groupText(COMMUNITY, PERSON, 'привет')),
    ).toBe('legacy');
  });

  test('id группы сравнивается точно: соседний id — старому', () => {
    expect(routes().owner(updates.joined(COMMUNITY - 1, PERSON, PERSON))).toBe(
      'legacy',
    );
    expect(routes().owner(updates.joined(-COMMUNITY, PERSON, PERSON))).toBe(
      'legacy',
    );
  });
});

describe('UpdateRoutes.chat: очередь группы сообщества', () => {
  test.each([
    ['chat_member', () => updates.joined(COMMUNITY, PERSON, PERSON)],
    ['my_chat_member', () => updates.botAdded(COMMUNITY, PERSON)],
    ['chat_join_request', () => updates.joinRequest(COMMUNITY, PERSON)],
  ])('%s группы сообщества — ключ chat.id', (_, make) => {
    expect(UpdateRoutes.chat(make(), String(COMMUNITY))).toBe(COMMUNITY);
  });

  test.each([
    ['chat_member', () => updates.joined(FOREIGN, PERSON, PERSON)],
    ['my_chat_member', () => updates.botAdded(STREAM_GROUP, PERSON)],
    ['chat_join_request', () => updates.joinRequest(FOREIGN, PERSON)],
  ])('%s другой группы — без очереди, как сейчас', (_, make) => {
    expect(UpdateRoutes.chat(make(), String(COMMUNITY))).toBeUndefined();
  });

  test('прочие ключи не меняются: личный чат, нажатие, текст группы', () => {
    const community = String(COMMUNITY);
    expect([
      UpdateRoutes.chat(updates.text(PERSON, 'привет'), community),
      UpdateRoutes.chat(updates.press(PERSON, 'k3f9a1', 1), community),
      UpdateRoutes.chat(
        updates.groupText(COMMUNITY, PERSON, 'привет'),
        community,
      ),
    ]).toEqual([PERSON, PERSON, COMMUNITY]);
  });

  test('isPrivate и updateId апдейта группы сообщества', () => {
    const update = updates.joined(COMMUNITY, PERSON, PERSON);

    expect(UpdateRoutes.isPrivate(update)).toBe(false);
    expect(UpdateRoutes.updateId(update)).toBe(update.update_id);
  });
});
