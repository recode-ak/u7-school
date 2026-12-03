import { describe, expect, it } from 'bun:test';
import {
  GroupParticipantAr,
  GroupParticipantArDef,
} from '@u7-scl/domain/stream';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { GroupParticipantId } from './group-participant-id';

// В1, П-1: id участника группы студентов выводится из человека — один человек
// даёт одну запись, вторая попытка создать ту же при гонке двух первых
// сигналов — конфликт версии, а не дубль в файле. Алгоритм id — sha256,
// домен его не знает: `uuid` приходит в `GroupParticipantAr.create` извне
// (образец — `enrollment-attempt-id.test.ts`).

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const T0 = Date.UTC(2026, 5, 1, 10);

describe('GroupParticipantId.of — id участника', () => {
  it('тот же человек — тот же id, другой человек — другой', () => {
    const first = GroupParticipantId.of(USER);

    expect(GroupParticipantId.of(USER)).toBe(first);
    expect(GroupParticipantId.of(OTHER_USER)).not.toBe(first);
  });

  it('id не совпадает с id пользователя', () => {
    expect(GroupParticipantId.of(USER)).not.toBe(USER);
  });

  it('id проходит схему состояния: запись с ним валидна', () => {
    const uuid = GroupParticipantId.of(USER);
    const ar = expectOk(GroupParticipantAr.create({ uuid, userId: USER }, T0));

    expect(ar.uuid).toBe(uuid);
    expect(
      v.safeParse(GroupParticipantArDef.state, ar.snapshot()).success,
    ).toBe(true);
  });
});
