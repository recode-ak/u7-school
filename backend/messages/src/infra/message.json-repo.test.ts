import { afterAll, describe, expect, test } from 'bun:test';
import { MessageAr } from '@u7-scl/domain/messages';
import { expectOk, TempDir } from 'dmg-core/testing';
import { IDS, T0, TEXT } from '../message/message.fixture';
import { MessageJsonRepo } from './message.json-repo';

// Только временный каталог: данные `data/` не читаются и не пишутся.

const tmpDir = TempDir.create('message-json-repo-');
afterAll(() => tmpDir.dispose());

const M1 = '11111111-1111-4111-8111-111111111111';
const M2 = '22222222-2222-4222-8222-222222222222';

/** Новый агрегат через `create` (ещё не записан). */
function make(uuid: string) {
  return expectOk(
    MessageAr.create(
      {
        uuid,
        fromUserId: IDS.alice,
        toUserId: IDS.bob,
        text: TEXT,
        replyTo: M2,
      },
      T0,
    ),
  );
}

describe('MessageJsonRepo', () => {
  test('save → findById: сообщение читается; другой uuid — undefined', async () => {
    const repo = new MessageJsonRepo(tmpDir.file('roundtrip.json'));
    const ar = make(M1);
    await repo.save(ar);

    expect((await repo.findById(M1))?.snapshot()).toEqual(ar.snapshot());
    expect(await repo.findById(M2)).toBeUndefined();
  });

  test('новый экземпляр над тем же файлом читает записанное; чужие записи остаются', async () => {
    const file = tmpDir.file('restart.json');
    const first = make(M1);
    await new MessageJsonRepo(file).save(first);
    await new MessageJsonRepo(file).save(make(M2));

    const reopened = new MessageJsonRepo(file);
    expect((await reopened.findById(M1))?.snapshot()).toEqual(first.snapshot());
    expect((await reopened.findById(M2))?.snapshot().fromUserId).toBe(
      IDS.alice,
    );
  });
});
