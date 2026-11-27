import { describe, expect, test } from 'bun:test';
import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { StreamCatalogScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  movedTo,
  refuse,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
} from '../streams-world.test-kit';

// Код каталога потоков: четыре чтения по статусам, порядок «набор, идущие,
// завершённые, архивные», независимые флаги адреса, переключатели — только
// если такие потоки есть. Транзит рантайма (переход, выход) проверен здесь
// один раз на модуль.

const trace = requestTrace('r-act');

const LEGEND =
  '🟡 — идёт набор   🔵 — идёт обучение   🟢 — завершён   ⚫ — в архиве';

/** Мир со всеми четырьмя статусами; архивный поток объявлен первым — порядок не по миру. */
const fullWorld = () =>
  new StreamsWorld()
    .withStream(streamOf(4, { status: 'archived', title: 'Архив' }))
    .withStream(streamOf(3, { status: 'completed', title: 'Зима' }))
    .withStream(streamOf(2, { status: 'active', title: 'Лето' }))
    .withStream(streamOf(1, { status: 'enrollment', title: 'Осень' }));

const open = (
  kit: RuntimeKit,
  params: { completed?: boolean; archived?: boolean } = {},
) =>
  kit.runtime.open(
    StreamCatalogScreenDef.at(params),
    RuntimeKit.options(subjectContext()),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

/** Переключатели каталога среди действий вида, в порядке объявления. */
const toggles = (screen: Opened) =>
  actionNames(screen).filter((name) =>
    ['showCompleted', 'showArchived', 'onlyActual'].includes(name),
  );

const dataOf = (screen: Opened) =>
  screen.view().data as {
    streams: { streamId: string; label: string }[];
    moreCompleted: boolean;
    moreArchived: boolean;
    onlyActual: boolean;
  };

describe('каталог потоков — данные', () => {
  test('по умолчанию — набор и идущие, чтение по каждому из четырёх статусов, легенда в данных', async () => {
    const kit = fullWorld().kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streams: [
        { streamId: streamId(1), label: '🟡 Осень' },
        { streamId: streamId(2), label: '🔵 Лето' },
      ],
      legend: LEGEND,
      moreCompleted: true,
      moreArchived: true,
      onlyActual: false,
    });
    expect(
      kit.ucs.calls
        .filter((call) => call.uc === 'listStreams')
        .map((call) => (call.input as { status: string }).status)
        .sort(),
    ).toEqual(['active', 'archived', 'completed', 'enrollment']);
  });

  test('завершённые включены — они идут после идущих, архивные не показаны и предлагаются', async () => {
    const screen = await open(fullWorld().kit(), { completed: true });

    expect(dataOf(screen)).toMatchObject({
      streams: [
        { streamId: streamId(1), label: '🟡 Осень' },
        { streamId: streamId(2), label: '🔵 Лето' },
        { streamId: streamId(3), label: '🟢 Зима' },
      ],
      moreCompleted: false,
      moreArchived: true,
      onlyActual: false,
    });
  });

  test('архивные включены без завершённых — флаги независимы', async () => {
    const screen = await open(fullWorld().kit(), { archived: true });

    expect(dataOf(screen)).toMatchObject({
      streams: [
        { streamId: streamId(1), label: '🟡 Осень' },
        { streamId: streamId(2), label: '🔵 Лето' },
        { streamId: streamId(4), label: '⚫ Архив' },
      ],
      moreCompleted: true,
      moreArchived: false,
      onlyActual: false,
    });
  });

  test('оба флага — порядок «набор, идущие, завершённые, архивные», включать больше нечего', async () => {
    const screen = await open(fullWorld().kit(), {
      completed: true,
      archived: true,
    });

    expect(dataOf(screen)).toMatchObject({
      streams: [
        { streamId: streamId(1), label: '🟡 Осень' },
        { streamId: streamId(2), label: '🔵 Лето' },
        { streamId: streamId(3), label: '🟢 Зима' },
        { streamId: streamId(4), label: '⚫ Архив' },
      ],
      moreCompleted: false,
      moreArchived: false,
      onlyActual: true,
    });
  });

  test('длинное название — подпись строки не длиннее 44 знаков, значок и начало названия на месте', async () => {
    const title =
      'Очень длинное название потока, которое не помещается в кнопку';
    const world = new StreamsWorld().withStream(streamOf(1, { title }));

    const [row] = dataOf(await open(world.kit())).streams;

    expect([...(row?.label ?? '')].length).toBeLessThanOrEqual(44);
    expect(row?.label.startsWith('🟡 Очень длинное название')).toBe(true);
  });

  test('отказ чтения потоков закрывает экран отказом', async () => {
    const kit = fullWorld().kit();
    kit.ucs.answer(
      ListStreamsUcDef,
      refuse(
        CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
      ),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'ACCESS_DENIED' },
    });
  });
});

describe('каталог потоков — действия', () => {
  test('завершённые и архивные есть, не показаны — предлагаются оба переключателя, «Только активные» нет', async () => {
    const screen = await open(fullWorld().kit());

    expect(toggles(screen)).toEqual(['showCompleted', 'showArchived']);
  });

  test('показано всё — вместо переключателей «Только активные»', async () => {
    const screen = await open(fullWorld().kit(), {
      completed: true,
      archived: true,
    });

    expect(toggles(screen)).toEqual(['onlyActual']);
  });

  test('завершённых и архивных нет вовсе — переключателей нет', async () => {
    const world = new StreamsWorld()
      .withStream(streamOf(1))
      .withStream(streamOf(2, { status: 'active' }));

    const screen = await open(world.kit());

    expect(toggles(screen)).toEqual([]);
    expect(actionNames(screen)).toContain('mainMenu');
  });

  test('каталог пуст — данные без строк и переключателей, остаётся выход в меню', async () => {
    const screen = await open(new StreamsWorld().kit());

    expect(dataOf(screen)).toMatchObject({
      streams: [],
      moreCompleted: false,
      moreArchived: false,
      onlyActual: false,
    });
    expect(toggles(screen)).toEqual([]);
    expect(actionNames(screen)).toContain('mainMenu');
  });

  test('набора и идущих нет, есть завершённые — пустой список и переключатель завершённых', async () => {
    const world = new StreamsWorld().withStream(
      streamOf(3, { status: 'completed' }),
    );

    const screen = await open(world.kit());

    expect(dataOf(screen)).toMatchObject({
      streams: [],
      moreCompleted: true,
      moreArchived: false,
    });
    expect(toggles(screen)).toEqual(['showCompleted']);
  });

  test('«Вкл. завершённые» — тот же экран с флагом completed', async () => {
    const screen = await open(fullWorld().kit());

    const outcome = await screen.act({
      action: 'showCompleted',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCatalog', { completed: true }));
  });

  test('«Вкл. архивированные» при включённых завершённых — оба флага', async () => {
    const screen = await open(fullWorld().kit(), { completed: true });

    const outcome = await screen.act({
      action: 'showArchived',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(
      movedTo('streamCatalog', { completed: true, archived: true }),
    );
  });

  test('«Только активные» — канонический адрес без флагов', async () => {
    const screen = await open(fullWorld().kit(), {
      completed: true,
      archived: true,
    });

    const outcome = await screen.act({
      action: 'onlyActual',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCatalog', {}));
  });

  test('строка списка — карточка этого потока', async () => {
    const screen = await open(fullWorld().kit());

    const outcome = await screen.act({
      action: 'open',
      input: { streamId: streamId(2) },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: streamId(2) }));
  });

  test('«Главное меню» — выход mainMenu', async () => {
    const screen = await open(fullWorld().kit());

    const outcome = await screen.act({
      action: 'mainMenu',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
