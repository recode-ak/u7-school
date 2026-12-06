import { describe, expect, test } from 'bun:test';
import {
  ListModulesUcDef,
  type ModuleSummary,
} from '@u7-scl/domain/course/contract';
import { StreamModulePickScreenDef } from '@u7-scl/ui';
import { CoreErrors, ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  MENTOR,
  MODULE,
  movedTo,
  refuse,
  StreamsWorld,
  subjectContext,
} from '../streams-world.test-kit';

// Экран выбора модуля мастера «Новый поток»: опубликованные модули
// строками, «🔄 Обновить список» перечитывает, «📋 Мои потоки» — переход на
// экран «Мои потоки» ментора. Пустой список — не пустой экран: строка-действие
// «Выбрать модуль» отключена с причиной, обновление и «Мои потоки» живы.

const trace = requestTrace('r-act');
const OTHER_MODULE = '00000000-0000-4000-8000-0000000a0102';
const NO_MODULES =
  'Опубликованных модулей нет — сначала создай модуль в конструкторе курсов';

const summary = (uuid: string, title: string): ModuleSummary => ({
  uuid,
  title,
  description: `Описание «${title}»`,
  status: 'published',
});

/** Мир потоков с ответом `listModules`: модули по порядку ответа. */
const kitWith = (...modules: ModuleSummary[]) => {
  const kit = new StreamsWorld().kit();
  kit.ucs.answer(ListModulesUcDef, ok(modules));
  return kit;
};

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    StreamModulePickScreenDef.at({}),
    RuntimeKit.options(subjectContext(MENTOR)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const actionNames = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

describe('выбор модуля — данные', () => {
  test('опубликованные модули строками: id и название, по порядку ответа; чтение — со статусом published', async () => {
    const kit = kitWith(
      summary(MODULE, 'Основы JavaScript'),
      summary(OTHER_MODULE, 'Продвинутый JavaScript'),
    );

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      modules: [
        { moduleId: MODULE, label: 'Основы JavaScript' },
        { moduleId: OTHER_MODULE, label: 'Продвинутый JavaScript' },
      ],
    });
    expect(callsOf(kit, 'listModules').map((call) => call.input)).toEqual([
      { status: 'published' },
    ]);
  });

  test('отказ чтения модулей закрывает экран отказом', async () => {
    const kit = new StreamsWorld().kit();
    kit.ucs.answer(
      ListModulesUcDef,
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

describe('выбор модуля — действия', () => {
  test('есть модули: «Выбрать модуль» строками, «Обновить список», «Мои потоки»; всё доступно', async () => {
    const screen = await open(kitWith(summary(MODULE, 'Основы JavaScript')));

    expect(actionNames(screen)).toEqual(['pick', 'refresh', 'myStreams']);
    for (const name of ['pick', 'refresh', 'myStreams']) {
      expect(actionOf(screen, name)?.availability).toEqual({
        kind: 'available',
      });
    }
    expect(StreamModulePickScreenDef.actions.refresh.label).toBe(
      '🔄 Обновить список',
    );
    expect(StreamModulePickScreenDef.actions.myStreams.label).toBe(
      '📋 Мои потоки',
    );
  });

  test('модулей нет: «Выбрать модуль» отключена с причиной, обновление и «Мои потоки» доступны', async () => {
    const screen = await open(kitWith());

    expect(screen.view().data).toStrictEqual({ modules: [] });
    expect(actionOf(screen, 'pick')?.availability).toEqual({
      kind: 'disabled',
      text: NO_MODULES,
    });
    expect(actionOf(screen, 'refresh')?.availability).toEqual({
      kind: 'available',
    });
    expect(actionOf(screen, 'myStreams')?.availability).toEqual({
      kind: 'available',
    });
  });
});

describe('выбор модуля — переходы', () => {
  test('строка модуля — переход на форму потока по этому модулю', async () => {
    const screen = await open(kitWith(summary(MODULE, 'Основы JavaScript')));

    const outcome = await screen.act({
      action: 'pick',
      input: { moduleId: MODULE },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('streamCreate', { moduleId: MODULE }));
  });

  test('«Обновить список» — экран тот же, модули перечитаны: новый опубликованный виден', async () => {
    const kit = kitWith();
    const screen = await open(kit);
    kit.ucs.answer(
      ListModulesUcDef,
      ok([summary(MODULE, 'Основы JavaScript')]),
    );

    const outcome = await screen.act({ action: 'refresh', revision: 1, trace });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().data).toStrictEqual({
      modules: [{ moduleId: MODULE, label: 'Основы JavaScript' }],
    });
    expect(callsOf(kit, 'listModules')).toHaveLength(2);
    expect(actionOf(screen, 'pick')?.availability).toEqual({
      kind: 'available',
    });
  });

  test('«Мои потоки» — переход на экран «Мои потоки» ментора', async () => {
    const screen = await open(kitWith(summary(MODULE, 'Основы JavaScript')));

    const outcome = await screen.act({
      action: 'myStreams',
      revision: 1,
      trace,
    });

    expect(outcome).toEqual(movedTo('mentorStreams', {}));
  });
});
