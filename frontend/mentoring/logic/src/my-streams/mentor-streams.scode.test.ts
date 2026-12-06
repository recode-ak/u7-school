import { describe, expect, test } from 'bun:test';
import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { MentorStreamsScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  ADMIN,
  MENTOR,
  MentoringWorld,
  movedTo,
  OTHER_MENTOR,
  refuse,
  streamId,
  streamOf,
  subjectContext,
} from '../mentoring-world.test-kit';

// Код экрана «Мои потоки»: потоки текущего человека — `listStreams` с его
// `mentorId` (D-72, DOM-18: отбор и порядок внутри статуса — дело домена, экран
// их не пересчитывает). Фильтр и страница — в адресе, канонический адрес без
// значений по умолчанию: фильтр `live` (набор и идёт, два чтения по статусу —
// набор раньше идущих) и первая страница. Прочие фильтры — одно чтение; `all` —
// без статуса. Страница — 8 строк, номер за концом — последняя. Текущий
// переключатель фильтра отключён. Экран открыт любому: чужих потоков в нём нет,
// потому что чтение отбирает по человеку, а не по роли.

const trace = requestTrace('r-act');
const PAGE_SIZE = 8;

type Filter = 'live' | 'completed' | 'archived' | 'all';

type Params = { filter?: Filter; page?: number };

type Data = {
  filter: Filter;
  streams: { streamId: string; label: string }[];
  page: number;
  pages: number;
};

const FILTERS: Filter[] = ['live', 'completed', 'archived', 'all'];

const open = (kit: RuntimeKit, params: Params = {}, subject: string = MENTOR) =>
  kit.runtime.open(
    MentorStreamsScreenDef.at(params),
    RuntimeKit.options(subjectContext(subject)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const dataOf = (screen: Opened) => screen.view().data as Data;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const act = (screen: Opened, action: string, input?: object) =>
  screen.act({
    action,
    ...(input === undefined ? {} : { input }),
    revision: 1,
    trace,
  });

/** Потоки на странице, в порядке показа. */
const shownIds = (screen: Opened) =>
  dataOf(screen).streams.map((row) => row.streamId);

/** Идентификаторы потоков мира с номерами `from…to`. */
const ids = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => streamId(from + i));

/** Мир с четырьмя потоками ментора — по одному в каждом статусе. */
const mixed = () =>
  new MentoringWorld()
    .withStream(streamOf(1, { status: 'archived' }))
    .withStream(streamOf(2, { status: 'active' }))
    .withStream(streamOf(3, { status: 'completed' }))
    .withStream(streamOf(4, { status: 'enrollment' }));

describe('мои потоки — чтения', () => {
  test('по умолчанию — «набор и идёт»: два чтения с ментором-субъектом, сначала набор, потом идущие', async () => {
    const kit = mixed().kit();

    const screen = await open(kit);

    expect(callsOf(kit, 'listStreams').map((call) => call.input)).toEqual([
      { mentorId: MENTOR, status: 'enrollment' },
      { mentorId: MENTOR, status: 'active' },
    ]);
    expect(dataOf(screen).filter).toBe('live');
    expect(shownIds(screen)).toEqual([streamId(4), streamId(2)]);
  });

  test('фильтр live в адресе — то же, что без фильтра', async () => {
    const kit = mixed().kit();

    const screen = await open(kit, { filter: 'live' });

    expect(callsOf(kit, 'listStreams')).toHaveLength(2);
    expect(shownIds(screen)).toEqual([streamId(4), streamId(2)]);
  });

  test.each([
    ['completed', 3],
    ['archived', 1],
  ] as const)(
    'фильтр %s — одно чтение со статусом, в списке только такие потоки',
    async (filter, expected) => {
      const kit = mixed().kit();

      const screen = await open(kit, { filter });

      expect(callsOf(kit, 'listStreams').map((call) => call.input)).toEqual([
        { mentorId: MENTOR, status: filter },
      ]);
      expect(shownIds(screen)).toEqual([streamId(expected)]);
    },
  );

  test('фильтр all — одно чтение без статуса, порядок домена сохранён, экран не сортирует', async () => {
    const kit = mixed().kit();

    const screen = await open(kit, { filter: 'all' });

    const calls = callsOf(kit, 'listStreams');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.input).toEqual({ mentorId: MENTOR });
    expect(shownIds(screen)).toEqual(ids(1, 4));
  });

  test('только потоки субъекта: чужие потоки в списке не появляются при любом фильтре', async () => {
    const world = mixed()
      .withStream(streamOf(5, { status: 'enrollment', mentorId: OTHER_MENTOR }))
      .withStream(streamOf(6, { status: 'active', mentorId: OTHER_MENTOR }))
      .withStream(streamOf(7, { status: 'completed', mentorId: OTHER_MENTOR }));

    for (const filter of FILTERS) {
      const kit = world.kit();

      const screen = await open(kit, { filter });

      expect(shownIds(screen)).not.toContain(streamId(5));
      expect(shownIds(screen)).not.toContain(streamId(6));
      expect(shownIds(screen)).not.toContain(streamId(7));
      for (const call of callsOf(kit, 'listStreams')) {
        expect((call.input as { mentorId: string }).mentorId).toBe(MENTOR);
      }
    }
  });

  test('читает тот, кто открыл: чтение идёт с его идентификатором, а не с идентификатором прежнего ментора', async () => {
    const kit = new MentoringWorld()
      .withStream(streamOf(1, { mentorId: OTHER_MENTOR }))
      .kit();

    const screen = await open(kit, {}, OTHER_MENTOR);

    expect(shownIds(screen)).toEqual([streamId(1)]);
    expect(
      callsOf(kit, 'listStreams').every(
        (call) =>
          (call.input as { mentorId: string }).mentorId === OTHER_MENTOR,
      ),
    ).toBe(true);
  });

  test('администратор без своих потоков — пусто, чужие потоки не показываются', async () => {
    const screen = await open(mixed().kit(), {}, ADMIN);

    expect(dataOf(screen).streams).toEqual([]);
    expect(dataOf(screen)).toMatchObject({ page: 0, pages: 1 });
  });

  test('отказ чтения (второго при live) закрывает экран, а не показывает половину списка', async () => {
    const kit = mixed().kit();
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

describe('мои потоки — строки', () => {
  test('подпись строки — значок статуса потока и название: набор, идёт, завершён, в архиве', async () => {
    const screen = await open(mixed().kit(), { filter: 'all' });

    expect(dataOf(screen).streams).toEqual([
      { streamId: streamId(1), label: '⚫ Поток 1' },
      { streamId: streamId(2), label: '🔵 Поток 2' },
      { streamId: streamId(3), label: '🟢 Поток 3' },
      { streamId: streamId(4), label: '🟡 Поток 4' },
    ]);
  });
});

describe('мои потоки — страницы', () => {
  const world = () => new MentoringWorld().withStreams(20);

  test('по 8 строк: первая страница — потоки 1…8, страниц три', async () => {
    const screen = await open(world().kit());

    expect(shownIds(screen)).toEqual(ids(1, PAGE_SIZE));
    expect(dataOf(screen)).toMatchObject({ page: 0, pages: 3 });
  });

  test('вторая страница — 9…16; последняя — остаток из четырёх', async () => {
    const second = await open(world().kit(), { page: 1 });
    const third = await open(world().kit(), { page: 2 });

    expect(shownIds(second)).toEqual(ids(9, 16));
    expect(shownIds(third)).toEqual(ids(17, 20));
    expect(dataOf(third)).toMatchObject({ page: 2, pages: 3 });
  });

  test('номер за концом — последняя страница, фактический номер в данных', async () => {
    const screen = await open(world().kit(), { page: 9 });

    expect(shownIds(screen)).toEqual(ids(17, 20));
    expect(dataOf(screen)).toMatchObject({ page: 2, pages: 3 });
  });

  test.each([
    [8, 1],
    [9, 2],
  ])('потоков %i — страниц %i', async (count, pages) => {
    const screen = await open(new MentoringWorld().withStreams(count).kit());

    expect(dataOf(screen).pages).toBe(pages);
  });

  test('«◀️ Пред.» скрыта на первой странице, «След. ▶️» — на последней; одна страница — листания нет', async () => {
    const first = await open(world().kit());
    const middle = await open(world().kit(), { page: 1 });
    const last = await open(world().kit(), { page: 2 });
    const single = await open(new MentoringWorld().withStreams(3).kit());

    expect(actionNames(first)).toContain('next');
    expect(actionNames(first)).not.toContain('prev');
    expect(actionNames(middle)).toEqual(
      expect.arrayContaining(['prev', 'next']),
    );
    expect(actionNames(last)).toContain('prev');
    expect(actionNames(last)).not.toContain('next');
    expect(actionNames(single)).not.toContain('prev');
    expect(actionNames(single)).not.toContain('next');
  });

  test('«След. ▶️» и «◀️ Пред.» — адрес соседней страницы; канонический адрес без фильтра по умолчанию и без нулевой страницы', async () => {
    const screen = await open(world().kit(), { page: 1 });

    const next = await act(screen, 'next');
    const prev = await act(screen, 'prev');

    expect(next).toEqual(movedTo('mentorStreams', { page: 2 }));
    expect(prev).toEqual(movedTo('mentorStreams', {}));
  });

  test('листание сохраняет фильтр', async () => {
    const completed = new MentoringWorld();
    for (let n = 1; n <= 20; n += 1) {
      completed.withStream(streamOf(n, { status: 'completed' }));
    }
    const screen = await open(completed.kit(), {
      filter: 'completed',
      page: 1,
    });

    const next = await act(screen, 'next');
    const prev = await act(screen, 'prev');

    expect(next).toEqual(
      movedTo('mentorStreams', { filter: 'completed', page: 2 }),
    );
    expect(prev).toEqual(movedTo('mentorStreams', { filter: 'completed' }));
  });

  test('листание — от фактической страницы: адрес за концом, «◀️ Пред.» ведёт на предпоследнюю', async () => {
    const screen = await open(world().kit(), { page: 9 });

    const outcome = await act(screen, 'prev');

    expect(outcome).toEqual(movedTo('mentorStreams', { page: 1 }));
  });
});

describe('мои потоки — переключатели фильтра', () => {
  test.each(FILTERS)(
    'текущий фильтр %s отключён, три остальных доступны',
    async (current) => {
      const screen = await open(mixed().kit(), { filter: current });

      for (const name of FILTERS) {
        expect(actionOf(screen, name)?.availability.kind).toBe(
          name === current ? 'disabled' : 'available',
        );
      }
    },
  );

  test('без фильтра в адресе текущий — «набор и идёт»', async () => {
    const screen = await open(mixed().kit());

    expect(actionOf(screen, 'live')?.availability.kind).toBe('disabled');
    expect(actionOf(screen, 'completed')?.availability.kind).toBe('available');
  });

  test('отключённый переключатель не исполняется', async () => {
    const screen = await open(mixed().kit());

    const outcome = await act(screen, 'live');

    expect(outcome).toEqual({ kind: 'unavailable', reason: 'disabled' });
  });

  test.each([
    ['completed', { filter: 'completed' }],
    ['archived', { filter: 'archived' }],
    ['all', { filter: 'all' }],
  ] as const)(
    'переключатель %s — адрес с фильтром, страница сброшена',
    async (action, params) => {
      const world = new MentoringWorld().withStreams(20);
      const screen = await open(world.kit(), { page: 2 });

      const outcome = await act(screen, action);

      expect(outcome).toEqual(movedTo('mentorStreams', params));
    },
  );

  test('возврат на «набор и идёт» — канонический адрес без фильтра', async () => {
    const screen = await open(mixed().kit(), { filter: 'archived' });

    const outcome = await act(screen, 'live');

    expect(outcome).toEqual(movedTo('mentorStreams', {}));
  });
});

describe('мои потоки — состояния и переходы', () => {
  test('потоков нет: список пуст, строки-действия нет, создание и выход живы', async () => {
    const screen = await open(new MentoringWorld().kit());

    expect(dataOf(screen).streams).toEqual([]);
    expect(dataOf(screen)).toMatchObject({ page: 0, pages: 1 });
    expect(actionNames(screen)).not.toContain('open');
    expect(actionNames(screen)).toEqual(
      expect.arrayContaining(['create', 'mainMenu', ...FILTERS]),
    );
  });

  test('скрытая строка-действие без потоков не исполняется', async () => {
    const screen = await open(new MentoringWorld().kit());

    const outcome = await act(screen, 'open', { streamId: streamId(1) });

    expect(outcome).toEqual({ kind: 'unavailable', reason: 'disabled' });
  });

  test('строка — карточка этого потока', async () => {
    const screen = await open(mixed().kit(), { filter: 'all' });

    const outcome = await act(screen, 'open', { streamId: streamId(3) });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: streamId(3) }));
  });

  test('«➕ Создать поток» — выбор модуля мастера потока; доступна и при потоках, и без них', async () => {
    const withStreams = await open(mixed().kit());
    const without = await open(new MentoringWorld().kit());

    expect(actionOf(withStreams, 'create')?.availability.kind).toBe(
      'available',
    );
    expect(actionOf(without, 'create')?.availability.kind).toBe('available');
    expect(await act(withStreams, 'create')).toEqual(
      movedTo('streamModulePick', {}),
    );
  });

  test('«Главное меню» — выход без данных', async () => {
    const screen = await open(mixed().kit());

    const outcome = await act(screen, 'mainMenu');

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
