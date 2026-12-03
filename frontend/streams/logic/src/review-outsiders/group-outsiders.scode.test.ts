import { describe, expect, test } from 'bun:test';
import {
  ExcludeOutsiderUcDef,
  GroupParticipantErrors,
  ListGroupOutsidersUcDef,
} from '@u7-scl/domain/stream/contract';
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

// Экран «Участники без основания» (Ф5.2, В10, П-7, UI-38): строки — ответ
// `listGroupOutsiders` в его порядке (давние первыми — порядок домена, экран
// не пересортировывает), имя и ник — одним чтением `getUsersByIds`. Одно
// действие строки «🚪 Исключить»: вход — только `participantId`, подпись
// строки готовая (`🚪 Исключить: <имя>`, до 44 знаков), подтверждение
// обязательно. Исключение оставляет на том же адресе и перечитывает; отказы
// `NOT_OUTSIDER`, `HAS_BASIS`, `NOT_FOUND` перехвачены. Основания и право
// считает домен (его тесты), экран их не пересчитывает (TST-08). Тексты вида —
// `group-outsiders.view.test.ts`.

const trace = requestTrace('r-act');

const PREFIX = '🚪 Исключить: ';
const NO_NAME_LABEL = '🚪 Исключить: без имени';
/** Предел подписи строки-кнопки беседы, знаки (как у каталога потоков). */
const ROW_LIMIT = 44;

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
};

const rowsOf = (screen: Opened) =>
  (screen.view().data as { outsiders: Row[] }).outsiders;

describe('«Участники без основания» — данные', () => {
  test('строки — по порядку ответа: участник, готовая подпись, имя, ник и момент входа; чтение пустым входом', async () => {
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
        },
        {
          participantId: OUTSIDER_TWO.participantId,
          label: `${PREFIX}${OUTSIDER_TWO_NAME}`,
          name: OUTSIDER_TWO_NAME,
          since: OUTSIDER_TWO.since,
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

  test('профиля нет — строка без имени и ника, подпись «🚪 Исключить: без имени», остальные строки целы', async () => {
    const kit = new GroupWorld()
      .withOutsiders(OUTSIDER_ONE, OUTSIDER_TWO)
      .withPerson(OUTSIDER_TWO.userId, OUTSIDER_TWO_NAME)
      .kit();

    const screen = await open(kit);

    expect(rowsOf(screen)[0]).toStrictEqual({
      participantId: OUTSIDER_ONE.participantId,
      label: NO_NAME_LABEL,
      since: OUTSIDER_ONE.since,
    });
    expect(rowsOf(screen)[1]?.name).toBe(OUTSIDER_TWO_NAME);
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

  test('имя в пределе подписи (44 знака с префиксом) — подпись целиком, без «…»', async () => {
    const fits = 'я'.repeat(ROW_LIMIT - [...PREFIX].length);
    const kit = world().withPerson(OUTSIDER_ONE.userId, fits).kit();

    const screen = await open(kit);

    expect(rowsOf(screen)[0]?.label).toBe(`${PREFIX}${fits}`);
    expect([...(rowsOf(screen)[0]?.label ?? '')]).toHaveLength(ROW_LIMIT);
  });

  test('имя длиннее предела — подпись обрезана до 44 знаков, последний знак «…», имя в данных целое', async () => {
    const tooLong = 'я'.repeat(ROW_LIMIT - [...PREFIX].length + 1);
    const kit = world().withPerson(OUTSIDER_ONE.userId, tooLong).kit();

    const screen = await open(kit);

    const [row] = rowsOf(screen);
    expect(row?.label).toBe(
      `${[...`${PREFIX}${tooLong}`].slice(0, ROW_LIMIT - 1).join('')}…`,
    );
    expect([...(row?.label ?? '')]).toHaveLength(ROW_LIMIT);
    expect(row?.name).toBe(tooLong);
  });

  test('список пуст — данные без строк, действие «Исключить» скрыто; профили не читаются', async () => {
    const kit = new GroupWorld().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({ outsiders: [] });
    expect(actionNames(screen)).toEqual([]);
    expect(callsOf(kit, 'getUsersByIds')).toEqual([]);
  });

  test('отказ домена на чтении списка (нет права решать) закрывает экран его же кодом', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      ListGroupOutsidersUcDef,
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
});

describe('«Участники без основания» — описание действия (UI-38)', () => {
  test('одно действие строки «🚪 Исключить»: ключ — participantId, подпись строки — поле label, вход — одно поле', () => {
    const exclude = GroupOutsidersScreenDef.actions.exclude;

    expect(exclude.label).toBe('🚪 Исключить');
    expect(exclude.row).toEqual({
      list: 'outsiders',
      key: 'participantId',
      label: 'label',
    });
    expect(Object.keys(exclude.input?.entries ?? {})).toEqual([
      'participantId',
    ]);
    expect(Object.keys(GroupOutsidersScreenDef.actions)).toEqual(['exclude']);
  });
});

describe('«Участники без основания» — «Исключить»', () => {
  test('в списке есть строки — действие одно, доступно; строки действия — participantId и готовые подписи, по порядку списка', async () => {
    const screen = await open(world().kit());

    expect(actionNames(screen)).toEqual(['exclude']);
    expect(screen.view().actions[0]?.availability).toEqual({
      kind: 'available',
    });
    expect(screen.view().actions[0]?.rows).toEqual([
      {
        value: OUTSIDER_ONE.participantId,
        label: `${PREFIX}${OUTSIDER_ONE_NAME}`,
      },
      {
        value: OUTSIDER_TWO.participantId,
        label: `${PREFIX}${OUTSIDER_TWO_NAME}`,
      },
    ]);
  });

  test('сначала подтверждение с текстами ux, UC не вызван', async () => {
    const kit = world().kit();
    const screen = await open(kit);

    const asked = await screen.act({
      action: 'exclude',
      input: { participantId: OUTSIDER_ONE.participantId },
      revision: 1,
      trace,
    });

    expect(asked).toEqual({
      kind: 'confirm',
      label: 'Исключить участника из группы студентов?',
      description:
        'Человек выйдет из группы. Вернуться он сможет по ссылке с заявкой.',
    });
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

  test('исключили последнего — список пуст, действий нет', async () => {
    const kit = new GroupWorld()
      .withOutsiders(OUTSIDER_ONE)
      .withPerson(OUTSIDER_ONE.userId, OUTSIDER_ONE_NAME)
      .kit();
    const screen = await open(kit);

    await screen.act({
      action: 'exclude',
      input: { participantId: OUTSIDER_ONE.participantId },
      confirmed: true,
      revision: 1,
      trace,
    });

    expect(screen.view().data).toStrictEqual({ outsiders: [] });
    expect(actionNames(screen)).toEqual([]);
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

  test('HAS_BASIS перехвачен (у участника появилось основание): экран перечитан, строка исчезла, отказа нет', async () => {
    const group = world().withBasis(OUTSIDER_ONE.participantId);
    const kit = group.kit();
    const screen = await open(kit);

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

  test('NOT_FOUND перехвачен: экран перечитан, отказа нет', async () => {
    const kit = world().kit();
    kit.ucs.answer(
      ExcludeOutsiderUcDef,
      refuse(
        GroupParticipantErrors.NOT_FOUND.make({
          participantId: OUTSIDER_ONE.participantId,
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

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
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
