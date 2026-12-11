import { describe, expect, test } from 'bun:test';
import { ExcludeOutsiderUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { GroupOutsidersScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  GroupWorld,
  ORGANIZER,
  OUTSIDER_ONE,
  OUTSIDER_ONE_NAME,
  OUTSIDER_ONE_NICK,
  OUTSIDER_TWO,
  OUTSIDER_TWO_NAME,
} from '../streams-group-world.test-kit';
import { refuse, subjectContext } from '../streams-world.test-kit';

// Экран «Участники без основания» (UI-38): строки — ответ
// `listGroupOutsiders` в его порядке (давние первыми — порядок домена, экран
// не пересортировывает), имя и ник — одним чтением `getUsersByIds`. Два
// действия строки, каждое на своём списке (UI-38): «🚪 Исключить» — строки
// `outsiders`, «✅ Оставить» — строки `keepRows` тех же людей в том же
// порядке. Вход — только `participantId`, подпись строки готовая
// (`🚪 Исключить: <имя>`, `✅ Оставить: <имя>`, до 44 знаков), подтверждение
// обязательно. Решение оставляет на том же адресе и перечитывает; отказы
// `NOT_OUTSIDER`, `HAS_BASIS`, `NOT_FOUND` перехвачены. Основания и право
// считает домен (его тесты), экран их не пересчитывает (TST-08). Тексты вида —
// `group-outsiders.view.test.ts`.

const trace = requestTrace('r-act');

const PREFIX = '🚪 Исключить: ';
const NO_NAME_LABEL = '🚪 Исключить: без имени';
const KEEP_PREFIX = '✅ Оставить: ';

/** Мир с двумя посторонними и профилями обоих (у второго нет ника). */
const world = () =>
  new GroupWorld()
    .withOutsiders(OUTSIDER_ONE, OUTSIDER_TWO)
    .withPerson(OUTSIDER_ONE.userId, OUTSIDER_ONE_NAME, OUTSIDER_ONE_NICK)
    .withPerson(OUTSIDER_TWO.userId, OUTSIDER_TWO_NAME);

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    GroupOutsidersScreenDef.at({}),
    RuntimeKit.options(subjectContext(ORGANIZER)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

type Row = {
  participantId: string;
  label: string;
  name?: string;
  nick?: string;
  since: number;
  directClosed: boolean;
};

const rowsOf = (screen: Opened) =>
  (screen.view().data as { outsiders: Row[] }).outsiders;

type KeepRow = { participantId: string; label: string };

const keepRowsOf = (screen: Opened) =>
  (screen.view().data as { keepRows: KeepRow[] }).keepRows;

describe('«Участники без основания» — данные', () => {
  test('строки — по порядку ответа: участник, готовая подпись, имя, ник и момент входа; «Оставить» — те же люди в том же порядке; чтение пустым входом', async () => {
    const kit = world().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      outsiders: [
        {
          participantId: OUTSIDER_ONE.participantId,
          label: `${PREFIX}${OUTSIDER_ONE_NAME}`,
          name: OUTSIDER_ONE_NAME,
          nick: OUTSIDER_ONE_NICK,
          since: OUTSIDER_ONE.since,
          directClosed: false,
        },
        {
          participantId: OUTSIDER_TWO.participantId,
          label: `${PREFIX}${OUTSIDER_TWO_NAME}`,
          name: OUTSIDER_TWO_NAME,
          since: OUTSIDER_TWO.since,
          directClosed: false,
        },
      ],
      keepRows: [
        {
          participantId: OUTSIDER_ONE.participantId,
          label: `${KEEP_PREFIX}${OUTSIDER_ONE_NAME}`,
        },
        {
          participantId: OUTSIDER_TWO.participantId,
          label: `${KEEP_PREFIX}${OUTSIDER_TWO_NAME}`,
        },
      ],
    });
    expect(
      callsOf(kit, 'listGroupOutsiders').map((call) => call.input),
    ).toEqual([{}]);
  });

  test('профили читаются одним getUsersByIds — все люди списка по порядку строк', async () => {
    const kit = world().kit();

    await open(kit);

    expect(callsOf(kit, 'getUsersByIds').map((call) => call.input)).toEqual([
      { userIds: [OUTSIDER_ONE.userId, OUTSIDER_TWO.userId] },
    ]);
  });

  test('профиля нет — строка без имени и ника, подписи «🚪 Исключить: без имени» и «✅ Оставить: без имени», остальные строки целы', async () => {
    const kit = new GroupWorld()
      .withOutsiders(OUTSIDER_ONE, OUTSIDER_TWO)
      .withPerson(OUTSIDER_TWO.userId, OUTSIDER_TWO_NAME)
      .kit();

    const screen = await open(kit);

    expect(rowsOf(screen)[0]).toStrictEqual({
      participantId: OUTSIDER_ONE.participantId,
      label: NO_NAME_LABEL,
      since: OUTSIDER_ONE.since,
      directClosed: false,
    });
    expect(rowsOf(screen)[1]?.name).toBe(OUTSIDER_TWO_NAME);
    expect(keepRowsOf(screen)[0]).toStrictEqual({
      participantId: OUTSIDER_ONE.participantId,
      label: '✅ Оставить: без имени',
    });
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

    expect(rowsOf(screen).map((row) => row.label)).toEqual([
      NO_NAME_LABEL,
      NO_NAME_LABEL,
    ]);
    expect(rowsOf(screen).every((row) => row.name === undefined)).toBe(true);
  });

  test.each([
    ['закрыт (blocked)', 'blocked', true],
    ['открыт (open)', 'open', false],
    ['признака нет', undefined, false],
  ] as const)(
    'личный чат %s — directClosed у строки',
    async (_, directChannel, directClosed) => {
      const kit = new GroupWorld()
        .withOutsiders(OUTSIDER_ONE)
        .withPerson(
          OUTSIDER_ONE.userId,
          OUTSIDER_ONE_NAME,
          OUTSIDER_ONE_NICK,
          directChannel,
        )
        .kit();

      const screen = await open(kit);

      expect(rowsOf(screen)[0]?.directClosed).toBe(directClosed);
    },
  );

  test('закрыт чат только у одного из двух — directClosed только у его строки', async () => {
    const kit = new GroupWorld()
      .withOutsiders(OUTSIDER_ONE, OUTSIDER_TWO)
      .withPerson(OUTSIDER_ONE.userId, OUTSIDER_ONE_NAME, undefined, 'blocked')
      .withPerson(OUTSIDER_TWO.userId, OUTSIDER_TWO_NAME, undefined, 'open')
      .kit();

    const screen = await open(kit);

    expect(rowsOf(screen).map((row) => row.directClosed)).toEqual([
      true,
      false,
    ]);
  });

  test('отказ getUsersByIds — directClosed false у всех строк', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      GetUsersByIdsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(rowsOf(screen).map((row) => row.directClosed)).toEqual([
      false,
      false,
    ]);
  });

  test('список пуст — данные без строк, действия «Исключить» и «Оставить» скрыты; профили не читаются', async () => {
    const kit = new GroupWorld().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({ outsiders: [], keepRows: [] });
    expect(actionNames(screen)).toEqual([]);
    expect(callsOf(kit, 'getUsersByIds')).toEqual([]);
  });
});

describe('«Участники без основания» — «Исключить»', () => {
  test('в списке есть строки — действий два, «Исключить» и «Оставить», оба доступны', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).toEqual(['exclude', 'keep']);
    expect(screen.view().actions.map((action) => action.availability)).toEqual([
      { kind: 'available' },
      { kind: 'available' },
    ]);
  });

  test('сначала подтверждение, UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const asked = await screen.act({
      action: 'exclude',
      input: { participantId: OUTSIDER_TWO.participantId },
      revision: 1,
      trace,
    });

    expect(asked).toMatchObject({ kind: 'confirm' });
    expect(callsOf(kit, 'excludeOutsider')).toEqual([]);
  });

  test('с подтверждением: excludeOutsider со строкой, по которой нажали; экран перечитан — строка исчезла, соседняя на месте', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'exclude',
      input: { participantId: OUTSIDER_TWO.participantId },
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'excludeOutsider').map((call) => call.input)).toEqual([
      { participantId: OUTSIDER_TWO.participantId },
    ]);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'listGroupOutsiders')).toHaveLength(2);
    expect(rowsOf(screen).map((row) => row.participantId)).toEqual([
      OUTSIDER_ONE.participantId,
    ]);
  });

  test('NOT_OUTSIDER перехвачен (строку уже убрали): экран перечитан, строки нет, отказа нет', async () => {
    const group = world();
    const kit = group.kit();
    const screen = await open(kit);
    group.withOutsiders(OUTSIDER_TWO);

    const outcome = await screen.act({
      action: 'exclude',
      input: { participantId: OUTSIDER_ONE.participantId },
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(rowsOf(screen).map((row) => row.participantId)).toEqual([
      OUTSIDER_TWO.participantId,
    ]);
  });

  test('отказ политики (ACCESS_DENIED) не перехвачен — вид отказа беседы, строки целы', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      ExcludeOutsiderUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({
          rule: 'canDecide',
          denyMessage: 'Решают организаторы школы',
        }),
      ),
    );
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'exclude',
      input: { participantId: OUTSIDER_ONE.participantId },
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
    expect(rowsOf(screen)).toHaveLength(2);
  });
});

describe('«Участники без основания» — «Оставить»', () => {
  test('сначала подтверждение, UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const asked = await screen.act({
      action: 'keep',
      input: { participantId: OUTSIDER_TWO.participantId },
      revision: 1,
      trace,
    });

    expect(asked).toMatchObject({ kind: 'confirm' });
    expect(callsOf(kit, 'keepOutsider')).toEqual([]);
  });

  test('с подтверждением: keepOutsider со строкой, по которой нажали; экран перечитан — строки нет в обоих списках, соседняя на месте', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'keep',
      input: { participantId: OUTSIDER_TWO.participantId },
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'keepOutsider').map((call) => call.input)).toEqual([
      { participantId: OUTSIDER_TWO.participantId },
    ]);
    expect(callsOf(kit, 'excludeOutsider')).toEqual([]);
    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(keepRowsOf(screen).map((row) => row.participantId)).toEqual([
      OUTSIDER_ONE.participantId,
    ]);
    expect(rowsOf(screen).map((row) => row.participantId)).toEqual([
      OUTSIDER_ONE.participantId,
    ]);
  });

  test('NOT_OUTSIDER перехвачен (строку уже убрали): экран перечитан, строки нет, отказа нет', async () => {
    const group = world();
    const kit = group.kit();
    const screen = await open(kit);
    group.withOutsiders(OUTSIDER_TWO);

    const outcome = await screen.act({
      action: 'keep',
      input: { participantId: OUTSIDER_ONE.participantId },
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(keepRowsOf(screen).map((row) => row.participantId)).toEqual([
      OUTSIDER_TWO.participantId,
    ]);
  });
});
