import { describe, expect, test } from 'bun:test';
import { StudentErrors } from '@u7-scl/domain/stream/contract';
import { StreamNextScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MODULE,
  MODULE_TITLE,
  movedTo,
  NEXT_MODULE,
  type NextPreference,
  type RecordStatus,
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
  VIEWER,
} from '../streams-world.test-kit';

// Код экрана «Что дальше?»: исход записи и выбор — из ответа
// `getStudentInStream`, название — из `getStream`; доступность действий
// экран по статусу не пересчитывает, а берёт из флагов данных (D-72).
// «Дальше» — только у прошедшего (`advanced`), «повторить» и «не решил» — у
// любого из трёх исходов (`advanced`, `not_advanced`, `unfinished`); подпись
// исхода — своя у каждого; вне завершения действий нет. Команда шлёт литерал выбора,
// `done` оставляет на том же адресе и перечитывает. Правила самого выбора —
// в `StudentAr.choosePreference`; тексты вида — в `stream-next.view.test.ts`.

const trace = requestTrace('r-act');
const STREAM = streamId(1);

const ADVANCED_NOTE = 'Модуль пройден.';
const NOT_ADVANCED_NOTE =
  'Модуль пройден, но не освоен — «дальше» откроется после повторного прохождения.';
const UNFINISHED_NOTE =
  'Модуль не пройден — «дальше» откроется после повторного прохождения.';
const STUDYING_NOTE =
  'Ты ещё учишься в этом потоке — выбор появится, когда поток завершится.';
const LEFT_NOTE = 'Ты больше не учишься в этом потоке — выбирать нечего.';
const NOBODY_NOTE = 'Ты не записан на этот поток — выбирать нечего.';
const NEXT_DISABLED = '«Дальше» доступно только при итоге «Пройден».';

/** Мир с потоком 1 и записью зрителя; нет `status` — записи нет. */
const world = (status?: RecordStatus, preference?: NextPreference) => {
  const base = new StreamsWorld().withStream(streamOf(1));
  return status === undefined
    ? base
    : base.withRecord(STREAM, status, preference);
};

const open = (kit: RuntimeKit, id = STREAM) =>
  kit.runtime.open(
    StreamNextScreenDef.at({ streamId: id }),
    RuntimeKit.options(subjectContext(VIEWER)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('«Что дальше?» — следующий модуль и срок темы', () => {
  test('прошёл, модуль не последний: название следующего модуля из курса', async () => {
    const kit = world('advanced').withNextModule().kit();

    const screen = await open(kit);

    expect(screen.view().data).toMatchObject({ nextModuleTitle: MODULE_TITLE });
    expect(screen.view().data).not.toHaveProperty('isLastModule');
    expect(callsOf(kit, 'getModulePlace').map((call) => call.input)).toEqual([
      { moduleId: MODULE },
    ]);
    expect(callsOf(kit, 'getModule').map((call) => call.input)).toEqual([
      { moduleId: NEXT_MODULE },
    ]);
  });

  test('место модуля не прочиталось: ни названия, ни признака последнего — экран открыт', async () => {
    const screen = await open(world('advanced').withoutModulePlace().kit());

    expect(screen.view().data).not.toHaveProperty('nextModuleTitle');
    expect(screen.view().data).not.toHaveProperty('isLastModule');
    expect(screen.view().data).toMatchObject({ canChooseNext: true });
  });

  test('следующий модуль есть, но не читается: названия нет, признака последнего — тоже', async () => {
    const screen = await open(
      world('advanced').withNextModule().withoutModule().kit(),
    );

    expect(screen.view().data).not.toHaveProperty('nextModuleTitle');
    expect(screen.view().data).not.toHaveProperty('isLastModule');
  });

  test('у темы срок удаления — день в данных', async () => {
    const w = new StreamsWorld()
      .withStream(streamOf(1, { topicRemovalDay: '2026-12-11' }))
      .withRecord(STREAM, 'not_advanced');

    const screen = await open(w.kit());

    expect(screen.view().data).toMatchObject({ topicRemovalDay: '2026-12-11' });
  });
});

describe('«Что дальше?» — данные по исходу записи', () => {
  test('прошёл (advanced), выбора не делал: «дальше» и «повторить» доступны, строка про оба основания, выбор — «Пока не решил»', async () => {
    const kit = world('advanced').kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choiceNoteLabel: ADVANCED_NOTE,
      preferenceLabel: 'Пока не решил',
      isLastModule: true,
      canChooseNext: true,
      canChooseRepeat: true,
    });
    expect(callsOf(kit, 'getStream').map((call) => call.input)).toEqual([
      { streamId: STREAM },
    ]);
    expect(
      callsOf(kit, 'getStudentInStream').map((call) => call.input),
    ).toEqual([{ streamId: STREAM }]);
  });

  test('не прошёл (not_advanced): «дальше» недоступно, «повторить» доступно; курс о следующем модуле не спрашивается', async () => {
    const kit = world('not_advanced').withNextModule().kit();
    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choiceNoteLabel: NOT_ADVANCED_NOTE,
      preferenceLabel: 'Пока не решил',
      canChooseNext: false,
      canChooseRepeat: true,
    });
    expect(callsOf(kit, 'getModulePlace')).toEqual([]);
  });

  test('не пройден (unfinished): своя подпись исхода, «дальше» недоступно, «повторить» доступно; курс о следующем модуле не спрашивается', async () => {
    const kit = world('unfinished').withNextModule().kit();
    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      choiceNoteLabel: UNFINISHED_NOTE,
      preferenceLabel: 'Пока не решил',
      canChooseNext: false,
      canChooseRepeat: true,
    });
    expect(callsOf(kit, 'getModulePlace')).toEqual([]);
  });

  test.each([
    ['wants_next', 'Хочу учиться дальше'],
    ['wants_repeat', 'Хочу повторить'],
    ['undecided', 'Пока не решил'],
  ] as const)('выбор %s — подпись выбора «%s»', async (preference, label) => {
    const screen = await open(world('advanced', preference).kit());

    expect(screen.view().data).toMatchObject({ preferenceLabel: label });
  });

  test.each([['active'], ['enrolled']] as const)(
    'запись %s: выбор появится после завершения — строка-причина, действий выбора нет',
    async (status) => {
      const screen = await open(world(status).kit());

      expect(screen.view().data).toStrictEqual({
        streamTitle: 'Поток 1',
        noteLabel: STUDYING_NOTE,
        canChooseNext: false,
        canChooseRepeat: false,
      });
    },
  );

  test('ушёл (abandoned): выбирать нечего', async () => {
    const screen = await open(world('abandoned').kit());

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      noteLabel: LEFT_NOTE,
      canChooseNext: false,
      canChooseRepeat: false,
    });
  });

  test('записи нет (пришёл по ссылке другой человек): «не записан», выбирать нечего', async () => {
    const screen = await open(world().kit());

    expect(screen.view().data).toStrictEqual({
      streamTitle: 'Поток 1',
      noteLabel: NOBODY_NOTE,
      canChooseNext: false,
      canChooseRepeat: false,
    });
  });

  test('запись в другом потоке не в счёт: своя запись берётся по потоку адреса', async () => {
    const other = world('advanced').withStream(streamOf(2));

    const screen = await open(other.kit(), streamId(2));

    expect(screen.view().data).toMatchObject({ noteLabel: NOBODY_NOTE });
  });

  test('потока нет — экран закрыт отказом с кодом потока', async () => {
    const screen = await open(world('advanced').kit(), streamId(9));

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});

const INVITE = 'https://t.me/+schoolStudentsInvite';

/** Нет ли в данных экрана поля ссылки в группу. */
const hasInvite = (screen: Opened): boolean =>
  'groupInviteUrl' in (screen.view().data as object);

describe('«Что дальше?» — «👥 Войти в группу»', () => {
  // Ссылку отдаёт `getGroupInvite` только тому, у кого есть основание.
  // Экран добавляет своё условие — выбор «дальше» или «повторить»;
  // основание и ссылку школы он не пересчитывает: во всех сценариях мир отвечает
  // ссылкой, поле решает только выбор человека.
  test.each([
    ['advanced', 'wants_next'],
    ['advanced', 'wants_repeat'],
    ['not_advanced', 'wants_repeat'],
    ['unfinished', 'wants_repeat'],
  ] as const)(
    'исход %s, выбор %s, ссылка пришла: groupInviteUrl в данных',
    async (status, preference) => {
      const kit = world(status, preference).withGroupInvite(INVITE).kit();

      const screen = await open(kit);

      expect(screen.view().data).toMatchObject({ groupInviteUrl: INVITE });
      expect(callsOf(kit, 'getGroupInvite').map((call) => call.input)).toEqual([
        {},
      ]);
    },
  );

  test('выбор сделан, ссылка не пришла: поля нет', async () => {
    const screen = await open(world('advanced', 'wants_next').kit());

    expect(hasInvite(screen)).toBe(false);
  });

  test.each([
    ['advanced', 'undecided'],
    ['not_advanced', 'undecided'],
    ['unfinished', 'undecided'],
  ] as const)(
    'исход %s, выбор «пока не решил» (%s): поля нет даже при пришедшей ссылке',
    async (status, preference) => {
      const screen = await open(
        world(status, preference).withGroupInvite(INVITE).kit(),
      );

      expect(hasInvite(screen)).toBe(false);
      expect(JSON.stringify(screen.view())).not.toContain(INVITE);
    },
  );

  test.each(['advanced', 'not_advanced', 'unfinished'] as const)(
    'исход %s, но выбор ещё не делал (в записи нет выбора): поля нет даже при пришедшей ссылке',
    async (status) => {
      const kit = world()
        .withUnchosenRecord(STREAM, status)
        .withGroupInvite(INVITE)
        .kit();

      const screen = await open(kit);

      expect(screen.view().data).not.toHaveProperty('preferenceLabel');
      expect(hasInvite(screen)).toBe(false);
    },
  );

  test.each([
    ['учится', world('active')],
    ['зачислен', world('enrolled')],
    ['ушёл', world('abandoned')],
    ['записи нет', world()],
  ] as const)('%s: поля нет даже при пришедшей ссылке', async (_, w) => {
    const screen = await open(w.withGroupInvite(INVITE).kit());

    expect(hasInvite(screen)).toBe(false);
    expect(JSON.stringify(screen.view())).not.toContain(INVITE);
  });

  test('выбор «дальше» нажат на экране: после перечитывания groupInviteUrl появляется', async () => {
    const kit = world('advanced').withGroupInvite(INVITE).kit();
    const screen = await open(kit);
    expect(hasInvite(screen)).toBe(false);

    await screen.act({ action: 'wantsNext', revision: 1, trace });

    expect(screen.view().data).toMatchObject({ groupInviteUrl: INVITE });
  });
});

describe('«Что дальше?» — доступность действий', () => {
  test('прошёл: три выбора и «К потоку» доступны', async () => {
    const screen = await open(world('advanced').kit());

    expect(actionNames(screen)).toEqual([
      'wantsNext',
      'wantsRepeat',
      'undecided',
      'toStream',
    ]);
    for (const name of actionNames(screen)) {
      expect(actionOf(screen, name)?.availability).toEqual({
        kind: 'available',
      });
    }
  });

  test('не прошёл: «дальше» отключено с причиной, «повторить», «не решил» и «К потоку» доступны', async () => {
    const screen = await open(world('not_advanced').kit());

    expect(actionNames(screen)).toEqual([
      'wantsNext',
      'wantsRepeat',
      'undecided',
      'toStream',
    ]);
    expect(actionOf(screen, 'wantsNext')?.availability).toEqual({
      kind: 'disabled',
      text: NEXT_DISABLED,
    });
    expect(actionOf(screen, 'wantsRepeat')?.availability).toEqual({
      kind: 'available',
    });
    expect(actionOf(screen, 'undecided')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('не пройден (unfinished): «дальше» отключено с причиной, «повторить», «не решил» и «К потоку» доступны', async () => {
    const screen = await open(world('unfinished').kit());

    expect(actionNames(screen)).toEqual([
      'wantsNext',
      'wantsRepeat',
      'undecided',
      'toStream',
    ]);
    expect(actionOf(screen, 'wantsNext')?.availability).toEqual({
      kind: 'disabled',
      text: NEXT_DISABLED,
    });
    expect(actionOf(screen, 'wantsRepeat')?.availability).toEqual({
      kind: 'available',
    });
    expect(actionOf(screen, 'undecided')?.availability).toEqual({
      kind: 'available',
    });
  });

  test.each([
    ['учится', world('active')],
    ['зачислен', world('enrolled')],
    ['ушёл', world('abandoned')],
    ['записи нет', world()],
  ] as const)('%s: три выбора скрыты, остаётся «К потоку»', async (_, w) => {
    const screen = await open(w.kit());

    expect(actionNames(screen)).toEqual(['toStream']);
    expect(actionOf(screen, 'toStream')?.availability).toEqual({
      kind: 'available',
    });
  });

  test.each(['not_advanced', 'unfinished'] as const)(
    'исход %s: причина отключения «дальше» совпадает с текстом ошибки домена NEXT_NOT_ALLOWED',
    async (status) => {
      const screen = await open(world(status).kit());

      expect(actionOf(screen, 'wantsNext')?.availability).toEqual({
        kind: 'disabled',
        text: StudentErrors.NEXT_NOT_ALLOWED.label,
      });
    },
  );
});

describe('«Что дальше?» — выбор', () => {
  test.each([
    ['wantsNext', 'wants_next', 'Хочу учиться дальше'],
    ['wantsRepeat', 'wants_repeat', 'Хочу повторить'],
    ['undecided', 'undecided', 'Пока не решил'],
  ] as const)(
    '«%s» — setNextPreference с потоком и литералом %s без ввода человека, экран остаётся и показывает «%s»',
    async (action, preference, label) => {
      // Начало — другой выбор, чтобы строка выбора заметно сменилась.
      const start = preference === 'undecided' ? 'wants_next' : 'undecided';
      const kit = world('advanced', start).kit();
      const screen = await open(kit);

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(
        callsOf(kit, 'setNextPreference').map((call) => call.input),
      ).toEqual([{ streamId: STREAM, preference }]);
      expect(screen.view().data).toMatchObject({ preferenceLabel: label });
      expect(callsOf(kit, 'getStudentInStream')).toHaveLength(2);
    },
  );

  test('не прошёл: «повторить» записано, «дальше» остаётся отключённым', async () => {
    const kit = world('not_advanced').kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'wantsRepeat',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      preferenceLabel: 'Хочу повторить',
      canChooseNext: false,
    });
    expect(actionOf(screen, 'wantsNext')?.availability).toMatchObject({
      kind: 'disabled',
    });
  });

  test('не пройден (unfinished): «повторить» записано, «дальше» остаётся отключённым', async () => {
    const kit = world('unfinished').kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'wantsRepeat',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      preferenceLabel: 'Хочу повторить',
      canChooseNext: false,
    });
    expect(callsOf(kit, 'setNextPreference').map((call) => call.input)).toEqual(
      [{ streamId: STREAM, preference: 'wants_repeat' }],
    );
  });

  test('повторное нажатие того же выбора — тот же экран, строка выбора прежняя', async () => {
    const kit = world('advanced', 'wants_repeat').kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'wantsRepeat',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      preferenceLabel: 'Хочу повторить',
    });
  });

  test('смена выбора: «повторить», затем «не решил» — строка выбора обновляется каждый раз', async () => {
    const screen = await open(world('advanced').kit());

    await screen.act({ action: 'wantsRepeat', revision: 1, trace });
    expect(screen.view().data).toMatchObject({
      preferenceLabel: 'Хочу повторить',
    });

    await screen.act({ action: 'undecided', revision: 2, trace });
    expect(screen.view().data).toMatchObject({
      preferenceLabel: 'Пока не решил',
    });
  });
});

describe('«Что дальше?» — отказы домена', () => {
  test('NEXT_NOT_ALLOWED перехвачен: экран перечитан — «дальше» теперь отключено', async () => {
    const w = world('advanced').withNextRefusal(
      StudentErrors.NEXT_NOT_ALLOWED.make(),
    );
    const screen = await open(w.kit());
    // Пока человек смотрел экран, исход записи сменился на «не прошёл».
    w.withRecord(STREAM, 'not_advanced');

    const outcome = await screen.act({
      action: 'wantsNext',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({ canChooseNext: false });
    expect(actionOf(screen, 'wantsNext')?.availability).toMatchObject({
      kind: 'disabled',
    });
  });

  test('NEXT_NOT_ALLOWED перехвачен: исход сменился на «не пройден» — подпись исхода и «дальше» отключено', async () => {
    const w = world('advanced').withNextRefusal(
      StudentErrors.NEXT_NOT_ALLOWED.make(),
    );
    const screen = await open(w.kit());
    w.withRecord(STREAM, 'unfinished');

    const outcome = await screen.act({
      action: 'wantsNext',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({
      choiceNoteLabel: UNFINISHED_NOTE,
      canChooseNext: false,
    });
  });

  test('NOT_COMPLETED перехвачен: экран перечитан — запись снова идёт, остаётся «К потоку»', async () => {
    const w = world('advanced').withNextRefusal(
      StudentErrors.NOT_COMPLETED.make(),
    );
    const screen = await open(w.kit());
    w.withRecord(STREAM, 'active');

    const outcome = await screen.act({
      action: 'wantsRepeat',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toMatchObject({ noteLabel: STUDYING_NOTE });
    expect(actionNames(screen)).toEqual(['toStream']);
  });

  test('отказ прав домена (ACCESS_DENIED) не перехвачен — вид отказа беседы, экран прежний', async () => {
    const w = world('advanced').withNextRefusal(
      CoreErrors.ACCESS_DENIED.make({ rule: 'allowAll', denyMessage: 'Нет' }),
    );
    const screen = await open(w.kit());
    const before = screen.view().data;

    const outcome = await screen.act({
      action: 'wantsRepeat',
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: { code: 'ACCESS_DENIED', caught: false },
    });
    expect(screen.view().data).toEqual(before);
  });
});

describe('«Что дальше?» — «К потоку» и границы адреса', () => {
  test('«К потоку» — переход на карточку этого потока', async () => {
    const screen = await open(world('advanced').kit());

    const outcome = await screen.act({
      action: 'toStream',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCard', { streamId: STREAM }));
  });
});

describe('«Что дальше?» — примеры и загрузка', () => {
  /** Примеры экрана по имени: ожидаемые данные берём из самих примеров (Р4-10). */
  const examples: Record<string, { params: unknown; data: unknown }> =
    StreamNextScreenDef.examples;

  test.each([
    ['notAdvanced', 'not_advanced'],
    ['unfinished', 'unfinished'],
  ] as const)(
    'пример %s: загрузка по записи %s даёт данные примера',
    async (name, status) => {
      const example = examples[name];
      expect(example).toBeDefined();
      const data = example?.data as {
        streamTitle: string;
        topicRemovalDay?: string;
      };
      const w = new StreamsWorld()
        .withStream(
          streamOf(1, {
            title: data.streamTitle,
            ...(data.topicRemovalDay === undefined
              ? {}
              : { topicRemovalDay: data.topicRemovalDay }),
          }),
        )
        .withRecord(STREAM, status);

      const screen = await open(w.kit());

      expect(screen.view().data).toStrictEqual(example?.data);
    },
  );
});
