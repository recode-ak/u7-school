import { describe, expect, test } from 'bun:test';
import {
  ALUMNI_REVIEW_BATCH,
  DismissAlumniUcDef,
  ListAlumniReviewUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { AlumniReviewScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  ALUMNI_GONE,
  ALUMNI_ONE,
  ALUMNI_ONE_NAME,
  ALUMNI_THREE,
  ALUMNI_THREE_NAME,
  ALUMNI_TWO,
  ALUMNI_TWO_NAME,
  AlumniWorld,
  REVIEW_MONTHS,
} from '../streams-alumni-world.test-kit';
import { ORGANIZER } from '../streams-group-world.test-kit';
import { refuse, subjectContext } from '../streams-world.test-kit';

// Экран «Пересмотр выпускников» (Ф7.3, В11, П-2, П-3, П-5, П-6): строки —
// ответ `listAlumniReview` в порядке домена (давние первыми, экран не
// пересортировывает), имя — одним чтением `getUsersByIds`. Выбор — состояние
// `selected` и локальные `toggle` (вход `userId`) и `selectAll`: сервер не
// зовётся. «Убрать выбранных» (с подтверждением) и «Оставить выбранных» (без
// него) берут из состояния только тех, кто есть в свежих данных. Действий строки
// нет (UI-38), перехватов нет: оба UC идемпотентны (П-6). Кому пора, право и
// решение по записям — тесты домена; тексты вида — `alumni-review.view.test.ts`.

const trace = requestTrace('r-act');

const NO_NAME = 'без имени';
const MARK = '✅ ';
const NOTHING_MARKED = 'Отметь выпускников в списке';

/** Мир с тремя выпускниками и профилями всех. */
const world = () =>
  new AlumniWorld()
    .withAlumni(ALUMNI_ONE, ALUMNI_TWO, ALUMNI_THREE)
    .withPerson(ALUMNI_ONE.userId, ALUMNI_ONE_NAME)
    .withPerson(ALUMNI_TWO.userId, ALUMNI_TWO_NAME)
    .withPerson(ALUMNI_THREE.userId, ALUMNI_THREE_NAME);

const options = () => RuntimeKit.options(subjectContext(ORGANIZER));

const open = (kit: RuntimeKit) =>
  kit.runtime.open(AlumniReviewScreenDef.at({}), options());

type Opened = Awaited<ReturnType<typeof open>>;

type Row = {
  userId: string;
  name?: string;
  streamTitle: string;
  lastStudiedAt: number;
  nextPreference: string;
};

const rowsOf = (screen: Opened) =>
  (screen.view().data as { alumni: Row[] }).alumni;

const selectedOf = (screen: Opened) =>
  (screen.view().state as { selected: string[] }).selected;

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Ответ о действии или локальном действии: скрытого в виде нет. */
const answerOf = (screen: Opened, name: string) =>
  [...screen.view().actions, ...screen.view().locals].find(
    (item) => item.name === name,
  )?.availability ?? { kind: 'hidden' };

/** Варианты локального `toggle` в виде: значение и подпись. */
const choicesOf = (screen: Opened) =>
  screen
    .view()
    .locals.find((local) => local.name === 'toggle')
    ?.fields.find((field) => field.name === 'userId')?.choices ?? [];

/** Отметить людей по одному, в порядке списка. */
const mark = async (screen: Opened, ...userIds: readonly string[]) => {
  for (const userId of userIds) {
    await screen.local({ name: 'toggle', input: { userId } });
  }
};

describe('«Пересмотр выпускников» — данные', () => {
  test('строки — по порядку ответа: человек, имя, поток, выпуск и выбор; срок школы рядом; чтение пустым входом', async () => {
    const kit = world().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      reviewMonths: REVIEW_MONTHS,
      alumni: [
        { ...ALUMNI_ONE, name: ALUMNI_ONE_NAME },
        { ...ALUMNI_TWO, name: ALUMNI_TWO_NAME },
        { ...ALUMNI_THREE, name: ALUMNI_THREE_NAME },
      ],
    });
    expect(callsOf(kit, 'listAlumniReview').map((call) => call.input)).toEqual([
      {},
    ]);
  });

  test('профили читаются одним getUsersByIds — все люди списка по порядку строк', async () => {
    const kit = world().kit();

    await open(kit);

    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      {
        userIds: [ALUMNI_ONE.userId, ALUMNI_TWO.userId, ALUMNI_THREE.userId],
      },
    ]);
  });

  test('профиля нет — строка без имени, остальные строки целы', async () => {
    const kit = new AlumniWorld()
      .withAlumni(ALUMNI_ONE, ALUMNI_TWO)
      .withPerson(ALUMNI_TWO.userId, ALUMNI_TWO_NAME)
      .kit();

    const screen = await open(kit);

    expect(rowsOf(screen)[0]).toStrictEqual({ ...ALUMNI_ONE });
    expect(rowsOf(screen)[1]?.name).toBe(ALUMNI_TWO_NAME);
  });

  test('отказ getUsersByIds — все строки без имени, экран открыт', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(rowsOf(screen)).toHaveLength(3);
    expect(rowsOf(screen).every((row) => row.name === undefined)).toBe(true);
  });

  test('список пуст — данные без строк, профили не читаются; срок школы на месте', async () => {
    const kit = new AlumniWorld().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      reviewMonths: REVIEW_MONTHS,
      alumni: [],
    });
    expect(callsOf(kit, 'getUsersByIds')).toEqual([]);
  });

  test('отказ домена на чтении списка (нет права решать) закрывает экран его же кодом', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      ListAlumniReviewUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canDecide',
          denyMessage: 'Решают организаторы школы',
        }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });

  test('подсказка экрана — «Реши, кто остаётся в группе студентов»', async () => {
    const screen = await open(world().kit());

    expect(screen.view().hint).toBe('Реши, кто остаётся в группе студентов');
  });
});

describe('«Пересмотр выпускников» — выбор (локальные действия)', () => {
  test('toggle: сервер не зовётся, человек в состоянии; повтор — снимает отметку', async () => {
    const kit = world().kit();
    const screen = await open(kit);
    const before = kit.ucs.names();

    await mark(screen, ALUMNI_TWO.userId);

    expect(kit.ucs.names()).toEqual(before);
    expect(selectedOf(screen)).toEqual([ALUMNI_TWO.userId]);

    await mark(screen, ALUMNI_TWO.userId);

    expect(selectedOf(screen)).toEqual([]);
  });

  test('toggle чужого id (его нет в данных) выбор не меняет', async () => {
    const screen = await open(world().kit());

    await mark(screen, ALUMNI_ONE.userId, ALUMNI_GONE);

    expect(selectedOf(screen)).toEqual([ALUMNI_ONE.userId]);
  });

  test('варианты toggle — все строки по порядку, подпись — имя; отмеченная — с «✅ »; нет имени — «без имени»', async () => {
    const kit = new AlumniWorld()
      .withAlumni(ALUMNI_ONE, ALUMNI_TWO, ALUMNI_THREE)
      .withPerson(ALUMNI_ONE.userId, ALUMNI_ONE_NAME)
      .withPerson(ALUMNI_TWO.userId, ALUMNI_TWO_NAME)
      .kit();
    const screen = await open(kit);

    expect(choicesOf(screen)).toEqual([
      { value: ALUMNI_ONE.userId, label: ALUMNI_ONE_NAME },
      { value: ALUMNI_TWO.userId, label: ALUMNI_TWO_NAME },
      { value: ALUMNI_THREE.userId, label: NO_NAME },
    ]);

    await mark(screen, ALUMNI_TWO.userId, ALUMNI_THREE.userId);

    expect(choicesOf(screen)).toEqual([
      { value: ALUMNI_ONE.userId, label: ALUMNI_ONE_NAME },
      { value: ALUMNI_TWO.userId, label: `${MARK}${ALUMNI_TWO_NAME}` },
      { value: ALUMNI_THREE.userId, label: `${MARK}${NO_NAME}` },
    ]);
  });

  test('selectAll без входа отмечает всех строк; повтор и отмеченный заранее не дублируются; один снят — selectAll возвращает его', async () => {
    const screen = await open(world().kit());
    const everyone = [
      ALUMNI_ONE.userId,
      ALUMNI_TWO.userId,
      ALUMNI_THREE.userId,
    ];

    await mark(screen, ALUMNI_TWO.userId);
    await screen.local({ name: 'selectAll' });

    expect(selectedOf(screen).toSorted()).toEqual(everyone.toSorted());

    await screen.local({ name: 'selectAll' });

    expect(selectedOf(screen)).toHaveLength(3);

    await mark(screen, ALUMNI_ONE.userId);

    expect(selectedOf(screen)).toHaveLength(2);

    await screen.local({ name: 'selectAll' });

    expect(selectedOf(screen).toSorted()).toEqual(everyone.toSorted());
  });

  test('полная пачка: selectAll отмечает все ALUMNI_REVIEW_BATCH строк, «Убрать» несёт их одной командой', async () => {
    const rows = Array.from({ length: ALUMNI_REVIEW_BATCH }, (_, index) => ({
      ...ALUMNI_ONE,
      userId: `00000000-0000-4000-8000-0000000a01${String(index).padStart(2, '0')}`,
    }));
    const kit = new AlumniWorld().withAlumni(...rows).kit();
    const screen = await open(kit);

    expect(choicesOf(screen)).toHaveLength(ALUMNI_REVIEW_BATCH);

    await screen.local({ name: 'selectAll' });
    await screen.act({
      action: 'dismiss',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'dismissAlumni').map((call) => call.input)).toEqual([
      { userIds: rows.map((row) => row.userId) },
    ]);
  });
});

describe('«Пересмотр выпускников» — доступность', () => {
  test('строк нет — «Убрать выбранных» и «Оставить выбранных» скрыты', async () => {
    const screen = await open(new AlumniWorld().kit());

    expect(answerOf(screen, 'dismiss')).toEqual({ kind: 'hidden' });
    expect(answerOf(screen, 'keep')).toEqual({ kind: 'hidden' });
  });

  test('строки есть, ничего не отмечено — оба отключены с причиной «Отметь выпускников в списке»', async () => {
    const screen = await open(world().kit());

    for (const name of ['dismiss', 'keep']) {
      expect(answerOf(screen, name)).toEqual({
        kind: 'disabled',
        text: NOTHING_MARKED,
      });
    }
  });

  test('отмечен хотя бы один — оба доступны', async () => {
    const screen = await open(world().kit());

    await mark(screen, ALUMNI_THREE.userId);

    for (const name of ['dismiss', 'keep']) {
      expect(answerOf(screen, name)).toEqual({ kind: 'available' });
    }
  });

  test('в состоянии только тот, кого в данных нет — действия отключены: отмечать нечего', async () => {
    const kit = world().kit();
    const opened = await open(kit);
    const restored = await kit.runtime.restore(
      {
        ...JSON.parse(JSON.stringify(opened.snapshot())),
        state: { selected: [ALUMNI_GONE] },
      },
      options(),
    );
    if (!restored.ok) throw new Error('ожидалось восстановление');

    for (const name of ['dismiss', 'keep']) {
      expect(answerOf(restored.value, name)).toEqual({
        kind: 'disabled',
        text: NOTHING_MARKED,
      });
    }
  });
});

describe('«Пересмотр выпускников» — «Убрать выбранных»', () => {
  test('сначала подтверждение с текстами ux, UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit);
    await mark(screen, ALUMNI_ONE.userId);

    const asked = await screen.act({
      action: 'dismiss',
      revision: 1,
      trace,
    });

    expect(asked).toEqual({
      kind: 'confirm',
      label: 'Убрать выбранных из группы студентов?',
      description:
        'Если других оснований остаться нет, бот исключит их из группы: вернуться они смогут по ссылке с заявкой.',
    });
    expect(callsOf(kit, 'dismissAlumni')).toEqual([]);
  });

  test('с подтверждением: dismissAlumni с отмеченными по порядку списка; экран перечитан — их нет, неотмеченный на месте', async () => {
    const kit = world().kit();
    const screen = await open(kit);
    await mark(screen, ALUMNI_ONE.userId, ALUMNI_THREE.userId);

    const outcome = await screen.act({
      action: 'dismiss',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'dismissAlumni').map((call) => call.input)).toEqual([
      { userIds: [ALUMNI_ONE.userId, ALUMNI_THREE.userId] },
    ]);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'listAlumniReview')).toHaveLength(2);
    expect(rowsOf(screen).map((row) => row.userId)).toEqual([
      ALUMNI_TWO.userId,
    ]);
  });

  test('команда берёт только отмеченных, кто есть в данных: человек, которого уже нет в списке, в UC не уходит (П-6)', async () => {
    const kit = world().kit();
    const opened = await open(kit);
    const restored = await kit.runtime.restore(
      {
        ...JSON.parse(JSON.stringify(opened.snapshot())),
        state: { selected: [ALUMNI_ONE.userId, ALUMNI_GONE] },
      },
      options(),
    );
    if (!restored.ok) throw new Error('ожидалось восстановление');

    await restored.value.act({
      action: 'dismiss',
      confirmed: true,
      revision: restored.value.view().revision,
      trace,
    });

    expect(callsOf(kit, 'dismissAlumni').map((call) => call.input)).toEqual([
      { userIds: [ALUMNI_ONE.userId] },
    ]);
  });

  test('убрали всех — список пуст, действий нет', async () => {
    const kit = world().kit();
    const screen = await open(kit);
    await screen.local({ name: 'selectAll' });

    await screen.act({
      action: 'dismiss',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(screen.view().data).toStrictEqual({
      reviewMonths: REVIEW_MONTHS,
      alumni: [],
    });
    expect(answerOf(screen, 'dismiss')).toEqual({ kind: 'hidden' });
    expect(answerOf(screen, 'keep')).toEqual({ kind: 'hidden' });
  });

  test('решённые исчезли из выбора: у оставшихся действия отключены, а следующий ответ несёт только заново отмеченного', async () => {
    const kit = world().kit();
    const screen = await open(kit);
    await mark(screen, ALUMNI_ONE.userId, ALUMNI_TWO.userId);
    await screen.act({
      action: 'dismiss',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(answerOf(screen, 'dismiss')).toEqual({
      kind: 'disabled',
      text: NOTHING_MARKED,
    });

    await mark(screen, ALUMNI_THREE.userId);
    await screen.act({ action: 'keep', revision: 2, trace });

    expect(callsOf(kit, 'keepAlumni').map((call) => call.input)).toEqual([
      { userIds: [ALUMNI_THREE.userId] },
    ]);
  });

  test('отказ политики (ACCESS_DENIED) не перехвачен — вид отказа беседы, строки целы', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      DismissAlumniUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canDecide',
          denyMessage: 'Решают организаторы школы',
        }),
      ),
    );
    const screen = await open(kit);
    await mark(screen, ALUMNI_ONE.userId);

    const outcome = await screen.act({
      action: 'dismiss',
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
    expect(rowsOf(screen)).toHaveLength(3);
  });
});

describe('«Пересмотр выпускников» — «Оставить выбранных»', () => {
  test('без подтверждения: keepAlumni с отмеченными; экран перечитан — их нет, остальные на месте', async () => {
    const kit = world().kit();
    const screen = await open(kit);
    await mark(screen, ALUMNI_ONE.userId, ALUMNI_TWO.userId);

    const outcome = await screen.act({ action: 'keep', revision: 1, trace });

    expect(callsOf(kit, 'keepAlumni').map((call) => call.input)).toEqual([
      { userIds: [ALUMNI_ONE.userId, ALUMNI_TWO.userId] },
    ]);
    expect(callsOf(kit, 'dismissAlumni')).toEqual([]);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(rowsOf(screen).map((row) => row.userId)).toEqual([
      ALUMNI_THREE.userId,
    ]);
  });

  test('отмеченный уже решён другим организатором (его нет в свежем списке): команда с ним идемпотентна, ошибки нет, список перечитан', async () => {
    const group = world();
    const kit = group.kit();
    const screen = await open(kit);
    await mark(screen, ALUMNI_ONE.userId, ALUMNI_TWO.userId);
    group.decideElsewhere(ALUMNI_TWO.userId);

    const outcome = await screen.act({ action: 'keep', revision: 1, trace });

    expect(callsOf(kit, 'keepAlumni').map((call) => call.input)).toEqual([
      { userIds: [ALUMNI_ONE.userId, ALUMNI_TWO.userId] },
    ]);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(rowsOf(screen).map((row) => row.userId)).toEqual([
      ALUMNI_THREE.userId,
    ]);
  });
});

describe('«Пересмотр выпускников» — выход', () => {
  test('«Главное меню» — выход mainMenu: доступно и со строками, и с пустым списком', async () => {
    for (const group of [world(), new AlumniWorld()]) {
      const screen = await open(group.kit());

      expect(answerOf(screen, 'mainMenu')).toEqual({ kind: 'available' });
      expect(
        await screen.act({ action: 'mainMenu', revision: 1, trace }),
      ).toEqual({ kind: 'exited', exit: 'mainMenu' });
    }
  });
});
