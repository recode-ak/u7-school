import { describe, expect, test } from 'bun:test';
import { GetUserStudyUcDef } from '@u7-scl/domain/stream/contract';
import { ProfileStudyScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import type { DataOf } from 'dmg-ui';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import {
  OWNER,
  ProfileWorld,
  refuse,
  studyRow,
} from '../profile-world.test-kit';

// Код окна «Учёба»: одно обязательное чтение `getUserStudy` по `userId`
// адреса; строки — как у домена (живые первыми, затем свежие), но без
// процентов и идентификаторов, а у ушедших без конца участия: он
// приблизительный. Поле без данных не отдаётся. Показано не больше десяти
// строк, остальные — числом. Слова и порядок строк — `profile-study.view.test.ts`.

type Data = DataOf<typeof ProfileStudyScreenDef>;

/** Строк, которые окно показывает; остальные участия — числом «ещё». */
const SHOWN = 10;

const ENROLLED = Date.UTC(2026, 8, 1, 10);
const ENDED = Date.UTC(2026, 11, 15, 10);

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    ProfileStudyScreenDef.at({ userId: OWNER }),
    RuntimeKit.options(),
  );

const dataOf = async (world: ProfileWorld): Promise<Data> =>
  (await open(world.kit())).view().data as Data;

describe('окно «Учёба» — чтение', () => {
  test('getUserStudy читается с userId адреса', async () => {
    const kit = new ProfileWorld().withStudy([studyRow(1)]).kit();

    await open(kit);

    expect(
      kit.ucs.calls
        .filter((call) => call.uc === 'getUserStudy')
        .map((call) => call.input),
    ).toStrictEqual([{ userId: OWNER }]);
  });

  test('отказ getUserStudy — отказ экрана', async () => {
    const kit = new ProfileWorld().withStudy([studyRow(1)]).kit();
    kit.ucs.answer(
      GetUserStudyUcDef,
      refuse(CoreErrors.SERVER_INTERNAL.make()),
    );

    const view = (await open(kit)).view();

    expect(view).toMatchObject({
      status: 'refused',
      refusal: { code: 'SERVER_INTERNAL' },
    });
  });
});

describe('окно «Учёба» — строка участия', () => {
  test('живое участие: название, статус, зачисление, шаги и время; процента и идентификаторов нет', async () => {
    const world = new ProfileWorld().withStudy([
      studyRow(1, {
        status: 'active',
        enrolledAt: ENROLLED,
        steps: { completed: 3, total: 10, percent: 30 },
        studyMs: 5_400_000,
      }),
    ]);

    const { rows } = await dataOf(world);

    expect(rows).toStrictEqual([
      {
        title: 'Поток 1',
        status: 'active',
        enrolledAt: ENROLLED,
        steps: { completed: 3, total: 10 },
        studyMs: 5_400_000,
      },
    ]);
  });

  test('пройденное участие: конец участия отдаётся', async () => {
    const world = new ProfileWorld().withStudy([
      studyRow(1, { status: 'advanced', enrolledAt: ENROLLED, endedAt: ENDED }),
    ]);

    const { rows } = await dataOf(world);

    expect(rows[0]).toStrictEqual({
      title: 'Поток 1',
      status: 'advanced',
      enrolledAt: ENROLLED,
      endedAt: ENDED,
    });
  });

  test('ушедший: причина отдаётся, конца участия нет — дата ухода не хранится', async () => {
    const world = new ProfileWorld().withStudy([
      studyRow(1, {
        status: 'abandoned',
        cause: 'by_mentor',
        enrolledAt: ENROLLED,
        endedAt: ENDED,
      }),
    ]);

    const { rows } = await dataOf(world);

    expect(rows[0]).toStrictEqual({
      title: 'Поток 1',
      status: 'abandoned',
      cause: 'by_mentor',
      enrolledAt: ENROLLED,
    });
  });

  test('поток не найден — названия нет', async () => {
    const { title: _title, ...lost } = studyRow(1, { enrolledAt: ENROLLED });
    const world = new ProfileWorld().withStudy([lost]);

    const { rows } = await dataOf(world);

    expect(rows[0]).toStrictEqual({ status: 'active', enrolledAt: ENROLLED });
  });
});

describe('окно «Учёба» — итоги', () => {
  test('итоги домена идут как есть', async () => {
    const summary = {
      since: ENROLLED,
      lastStudyAt: ENDED,
      studyDays: 41,
      rhythm: { periodWeeks: 14, activeWeeks: 11, longestStreak: 6 },
    };
    const world = new ProfileWorld().withStudy([studyRow(1)], summary);

    const data = await dataOf(world);

    expect(data).toMatchObject(summary);
  });

  test('поля итогов без данных не отдаются', async () => {
    const world = new ProfileWorld().withStudy([studyRow(1)], {
      since: ENROLLED,
    });

    const data = await dataOf(world);

    expect(data.since).toBe(ENROLLED);
    expect(Object.keys(data)).not.toContain('lastStudyAt');
    expect(Object.keys(data)).not.toContain('studyDays');
    expect(Object.keys(data)).not.toContain('rhythm');
  });

  test('участий нет: строк нет, итогов нет', async () => {
    const data = await dataOf(new ProfileWorld());

    expect(data).toStrictEqual({ rows: [], more: 0 });
  });
});

describe('окно «Учёба» — предел строк', () => {
  const rowsOf = (count: number) =>
    Array.from({ length: count }, (_, n) => studyRow(n + 1));

  test.each([
    [SHOWN, 0],
    [SHOWN + 1, 1],
  ] as const)('участий %p: показано десять, «ещё» %p', async (count, more) => {
    const world = new ProfileWorld().withStudy(rowsOf(count));

    const data = await dataOf(world);

    expect(data.rows.map((row) => row.title)).toEqual(
      rowsOf(SHOWN).map((row) => row.title),
    );
    expect(data.more).toBe(more);
  });
});
