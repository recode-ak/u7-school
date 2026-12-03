import { describe, expect, it } from 'bun:test';
import { ok } from 'dmg-core';
import { StreamTopicsFake } from './stream-topics.fake';
import { HANDLE, refused } from './stream-topics.fixture';
import { StreamTopicsSlot } from './stream-topics.slot';

// Держатель порта тем (Ф6, В4): сборка создаёт его до адаптера бота, поэтому
// ER и Job получают порт сразу, а адаптер привязывается позже. Не привязан —
// «тем нет»: поток без темы — норма, а не сбой.

describe('StreamTopicsSlot', () => {
  it('до привязки все вызовы отказывают причиной rejected и ничего не бросают', async () => {
    const slot = new StreamTopicsSlot();

    expect(await slot.create('Поток')).toEqual(refused('rejected'));
    expect(await slot.rename(HANDLE, 'Поток')).toEqual(refused('rejected'));
    expect(await slot.remove(HANDLE)).toEqual(refused('rejected'));
  });

  it('после привязки вызовы и исходы проходят насквозь', async () => {
    const slot = new StreamTopicsSlot();
    const port = new StreamTopicsFake();
    port.createOutcome = () => ok(HANDLE);
    port.renameOutcome = () => refused('foreign');
    port.removeOutcome = () => refused('unavailable');
    slot.bind(port);

    expect(await slot.create('Поток')).toEqual(ok(HANDLE));
    expect(await slot.rename(HANDLE, '🏁 Поток')).toEqual(refused('foreign'));
    expect(await slot.remove(HANDLE)).toEqual(refused('unavailable'));
    expect(port.calls).toEqual([
      { op: 'create', title: 'Поток' },
      { op: 'rename', topic: HANDLE, title: '🏁 Поток' },
      { op: 'remove', topic: HANDLE },
    ]);
  });

  it('повторная привязка — исключение: дефект сборки, а не рабочий случай', () => {
    const slot = new StreamTopicsSlot();
    slot.bind(new StreamTopicsFake());

    expect(() => slot.bind(new StreamTopicsFake())).toThrow();
  });
});
