import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { GroupSetupAr, GroupSetupArDef } from './group-setup.ar';
import { GroupSetupEvents } from './group-setup.events';

// Настройка группы студентов: запись на школу — «что нашла последняя проверка
// группы». Проверку делает Job через порт бота; агрегат отмечает итог и при
// каждой проверке с проблемами публикует событие — организаторам приходит
// напоминание, пока группу не поправят (выбор Нурболата: каждый запуск, без
// памяти о прошлых сообщениях). Часы — параметр `at` (DOM-14).

const SETUP = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const T0 = Date.UTC(2026, 11, 4, 10);
const T1 = T0 + 60_000;

const found = (problems: readonly ('notForum' | 'hiddenHistory')[]) =>
  GroupSetupEvents.problemsFound.make({
    setupId: SETUP,
    problems: [...problems],
  });

describe('GroupSetupAr', () => {
  it('новая запись: проблем нет, проверки не было, событий нет', () => {
    const ar = expectOk(GroupSetupAr.create({ uuid: SETUP }, T0));

    expect(ar.snapshot()).toStrictEqual({
      uuid: SETUP,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
      problems: [],
    });
    expect(ar.pullEvents()).toEqual([]);
    expect(v.safeParse(GroupSetupArDef.state, ar.snapshot()).success).toBe(
      true,
    );
  });

  it('проверка с проблемами: итог и момент записаны, событие problemsFound', () => {
    const ar = expectOk(GroupSetupAr.create({ uuid: SETUP }, T0));

    expect(expectOk(ar.check(['hiddenHistory'], T1))).toBe('problems');

    expect(ar.snapshot()).toMatchObject({
      problems: ['hiddenHistory'],
      checkedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([found(['hiddenHistory'])]);
  });

  it('те же проблемы при следующей проверке — событие снова: напоминание каждый запуск', () => {
    const ar = GroupSetupAr.restore({
      uuid: SETUP,
      createdAt: T0,
      updatedAt: T0,
      version: 1,
      problems: ['notForum'],
      checkedAt: T0,
    });

    expect(expectOk(ar.check(['notForum'], T1))).toBe('problems');
    expect(ar.pullEvents()).toEqual([found(['notForum'])]);
  });

  it('проблем нет — итог записан, события нет', () => {
    const ar = GroupSetupAr.restore({
      uuid: SETUP,
      createdAt: T0,
      updatedAt: T0,
      version: 1,
      problems: ['notForum'],
      checkedAt: T0,
    });

    expect(expectOk(ar.check([], T1))).toBe('fine');
    expect(ar.snapshot()).toMatchObject({ problems: [], checkedAt: T1 });
    expect(ar.pullEvents()).toEqual([]);
  });
});
