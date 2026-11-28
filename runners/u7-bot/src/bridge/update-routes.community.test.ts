import { describe, expect, test } from 'bun:test';
import { TestUpdates } from 'dmg-ui/tg-bot/testing';
import type { DialogState } from '../legacy-ui';
import { UpdateRoutes } from './update-routes';

// Группы школы в правиле «чей апдейт» (Ф7, Р-5, Р-7; Ф6 трека streams-dmg-ui):
// апдейты участников группы сообщества и группы студентов — беседе и с ключом
// очереди `chat.id` своей группы. Прочее — в `update-routes.test.ts`.

const PERSON = 1001;
const COMMUNITY = -100_123_456_789;
const STUDENT_GROUP = -100_555_000_111;
const FOREIGN = -1_007_777_777_777;
const ANCHOR: DialogState = { path: 'school/bridge', seq: 3 };

const updates = new TestUpdates();

const routes = (dialog?: DialogState) =>
  new UpdateRoutes(
    { dialogOf: (tgId: number) => (tgId === PERSON ? dialog : undefined) },
    String(COMMUNITY),
    String(STUDENT_GROUP),
  );

describe('UpdateRoutes.owner: группы школы', () => {
  test.each([
    ['группа сообщества', COMMUNITY],
    ['группа студентов', STUDENT_GROUP],
  ])(
    '%s: все виды апдейта участников — беседе, в том числе при якоре и без диалога',
    (_, group) => {
      const all = [
        updates.joined(group, PERSON, PERSON),
        updates.left(group, PERSON, PERSON),
        updates.botAdded(group, PERSON),
        updates.botRemoved(group, PERSON),
        updates.joinRequest(group, PERSON),
      ];

      expect(all.map((u) => routes(ANCHOR).owner(u))).toEqual(
        all.map(() => 'openSchool'),
      );
      expect(all.map((u) => routes().owner(u))).toEqual(
        all.map(() => 'openSchool'),
      );
    },
  );

  test('чужая группа — участники, бот и заявка остаются старому', () => {
    const all = [
      updates.joined(FOREIGN, PERSON, PERSON),
      updates.left(FOREIGN, PERSON, PERSON),
      updates.botAdded(FOREIGN, PERSON),
      updates.botRemoved(FOREIGN, PERSON),
      updates.joinRequest(FOREIGN, PERSON),
    ];

    expect(all.map((u) => routes(ANCHOR).owner(u))).toEqual(
      all.map(() => 'legacy'),
    );
  });

  test.each([
    ['группа сообщества', COMMUNITY],
    ['группа студентов', STUDENT_GROUP],
  ])('текст в группе (%s) — по-прежнему старому', (_, group) => {
    expect(
      routes(ANCHOR).owner(updates.groupText(group, PERSON, 'привет')),
    ).toBe('legacy');
  });

  test.each([
    ['группа сообщества', COMMUNITY],
    ['группа студентов', STUDENT_GROUP],
  ])('id группы (%s) сравнивается точно: соседний id — старому', (_, group) => {
    expect(routes().owner(updates.joined(group - 1, PERSON, PERSON))).toBe(
      'legacy',
    );
    expect(routes().owner(updates.joined(-group, PERSON, PERSON))).toBe(
      'legacy',
    );
  });
});

const chatOf = (update: unknown) =>
  UpdateRoutes.chat(update, String(COMMUNITY), String(STUDENT_GROUP));

describe('UpdateRoutes.chat: очередь групп школы', () => {
  test.each([
    ['chat_member', () => updates.joined(COMMUNITY, PERSON, PERSON)],
    ['my_chat_member', () => updates.botAdded(COMMUNITY, PERSON)],
    ['chat_join_request', () => updates.joinRequest(COMMUNITY, PERSON)],
  ])('%s группы сообщества — ключ chat.id', (_, make) => {
    expect(chatOf(make())).toBe(COMMUNITY);
  });

  test.each([
    [
      'chat_member: вступил',
      () => updates.joined(STUDENT_GROUP, PERSON, PERSON),
    ],
    ['chat_member: вышел', () => updates.left(STUDENT_GROUP, PERSON, PERSON)],
    ['my_chat_member', () => updates.botAdded(STUDENT_GROUP, PERSON)],
    ['chat_join_request', () => updates.joinRequest(STUDENT_GROUP, PERSON)],
  ])('%s группы студентов — ключ chat.id группы студентов', (_, make) => {
    expect(chatOf(make())).toBe(STUDENT_GROUP);
  });

  test.each([
    ['chat_member', () => updates.joined(FOREIGN, PERSON, PERSON)],
    ['my_chat_member', () => updates.botAdded(FOREIGN, PERSON)],
    ['chat_join_request', () => updates.joinRequest(FOREIGN, PERSON)],
  ])('%s другой группы — без очереди, как сейчас', (_, make) => {
    expect(chatOf(make())).toBeUndefined();
  });

  test('прочие ключи не меняются: личный чат, нажатие, текст группы', () => {
    expect([
      chatOf(updates.text(PERSON, 'привет')),
      chatOf(updates.press(PERSON, 'k3f9a1', 1)),
      chatOf(updates.groupText(COMMUNITY, PERSON, 'привет')),
      chatOf(updates.groupText(STUDENT_GROUP, PERSON, 'привет')),
    ]).toEqual([PERSON, PERSON, COMMUNITY, STUDENT_GROUP]);
  });

  test.each([
    ['группы сообщества', COMMUNITY],
    ['группы студентов', STUDENT_GROUP],
  ])('isPrivate и updateId апдейта %s', (_, group) => {
    const update = updates.joined(group, PERSON, PERSON);

    expect(UpdateRoutes.isPrivate(update)).toBe(false);
    expect(UpdateRoutes.updateId(update)).toBe(update.update_id);
  });
});
