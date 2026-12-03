import { describe, expect, it } from 'bun:test';
import {
  GroupParticipantAr,
  GroupParticipantArDef,
} from '@u7-scl/domain/stream';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { GroupParticipantId } from './group-participant-id';

// В1, П-1: id участника группы студентов выводится из пары «человек + школа» —
// один агрегат на пару, вторая попытка создать тот же при гонке двух первых
// сигналов — конфликт версии, а не дубль в файле. Алгоритм id — sha256, домен
// его не знает: `uuid` приходит в `GroupParticipantAr.create` извне (образец —
// `enrollment-attempt-id.test.ts`).

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const OTHER_SCHOOL = 'a0000000-0000-4000-8000-000000000002';
const T0 = Date.UTC(2026, 5, 1, 10);

describe('GroupParticipantId — id участника', () => {
  it('та же пара — тот же id, другой человек — другой', () => {
    const first = GroupParticipantId.of(SCHOOL, USER);

    expect(GroupParticipantId.of(SCHOOL, USER)).toBe(first);
    expect(GroupParticipantId.of(SCHOOL, OTHER_USER)).not.toBe(first);
  });

  it('другая школа — другой id: агрегат на пару человек + школа (В1)', () => {
    expect(GroupParticipantId.of(OTHER_SCHOOL, USER)).not.toBe(
      GroupParticipantId.of(SCHOOL, USER),
    );
  });

  it('id не совпадает с id пользователя', () => {
    expect(GroupParticipantId.of(SCHOOL, USER)).not.toBe(USER);
  });

  it('id проходит схему состояния: запись с ним валидна', () => {
    const uuid = GroupParticipantId.of(SCHOOL, USER);
    const ar = expectOk(GroupParticipantAr.create({ uuid, userId: USER }, T0));

    expect(ar.uuid).toBe(uuid);
    expect(
      v.safeParse(GroupParticipantArDef.state, ar.snapshot()).success,
    ).toBe(true);
  });
});
