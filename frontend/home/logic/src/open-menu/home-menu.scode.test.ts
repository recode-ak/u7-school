import { describe, expect, test } from 'bun:test';
import { ListOwnStudentsUcDef } from '@u7-scl/domain/stream/contract';
import { USER_NAME_DEFAULT } from '@u7-scl/domain/user/contract';
import { HomeMenuScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  HomeWorld,
  movedTo,
  type PersonSeed,
  personOf,
  refuse,
  subjectContext,
} from '../home-world.test-kit';

// Код экрана «Главное меню»: пять дверей и справка. «Школа», «Курсы» и
// «Профиль» — всем; «Моя учёба» — по данным: у человека есть записи студента
// (`listOwnStudents`, читается один раз, отказ чтения скрывает только её);
// «Менторинг» — по субъекту: ментор школы или админ (показ, не защита —
// защита в UC, D-UI-29). «Помощь» — локальное действие: переключает
// `state.help`, всегда доступно. Имя временное (`nameSource: 'default'`) —
// имя в данных пустое и стоит признак `nameMissing`: подсказку про «Профиль»
// показывает вид. Субъекта нет — состав гостя, имя пустое, броска нет.

const trace = requestTrace('r-act');

type Data = { name: string; hasStudy: boolean; nameMissing: boolean };

type Person = PersonSeed | undefined;

const open = (kit: RuntimeKit, person: Person) =>
  kit.runtime.open(
    HomeMenuScreenDef.at({}),
    RuntimeKit.options(
      subjectContext(person === undefined ? undefined : personOf(person)),
    ),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const dataOf = (screen: Opened) => screen.view().data as Data;

const doorsOf = (screen: Opened) =>
  screen.view().actions.map((action) => action.name);

const localsOf = (screen: Opened) =>
  screen.view().locals.map((local) => local.name);

const stateOf = (screen: Opened) => screen.view().state as { help: boolean };

const act = (screen: Opened, action: string) =>
  screen.act({ action, revision: 1, trace });

const examples = HomeMenuScreenDef.examples as Readonly<
  Record<string, { data: Data }>
>;

/** Данные примера Def по имени: сверка загрузки с тем, что описано в Def. */
const exampleData = (name: string): Data => {
  const example = examples[name];
  if (example === undefined) throw new Error(`нет примера ${name}`);
  return example.data;
};

describe('главное меню — состав дверей по человеку', () => {
  test.each([
    ['гость', {}, false, ['school', 'courses', 'profile']],
    [
      'студент (запись есть)',
      {},
      true,
      ['school', 'courses', 'study', 'profile'],
    ],
    [
      'ментор школы',
      { mentor: true },
      false,
      ['school', 'courses', 'mentoring', 'profile'],
    ],
    [
      'админ',
      { admin: true },
      false,
      ['school', 'courses', 'mentoring', 'profile'],
    ],
    [
      'студент и ментор',
      { mentor: true },
      true,
      ['school', 'courses', 'study', 'mentoring', 'profile'],
    ],
  ] as const)(
    '%s — двери по порядку, «Помощь» — всегда',
    async (_title, person, studies, doors) => {
      const kit = (
        studies ? new HomeWorld().withStudy() : new HomeWorld()
      ).kit();

      const screen = await open(kit, person);

      expect(screen.view().status).toBe('ready');
      expect(doorsOf(screen)).toEqual([...doors]);
      expect(localsOf(screen)).toEqual(['help']);
    },
  );

  test('человека нет (субъект не определён) — состав гостя, имя пустое, без отказа', async () => {
    const screen = await open(new HomeWorld().kit(), undefined);

    expect(screen.view().status).toBe('ready');
    expect(doorsOf(screen)).toEqual(['school', 'courses', 'profile']);
    expect(localsOf(screen)).toEqual(['help']);
    expect(dataOf(screen)).toEqual(exampleData('anonymous'));
  });
});

describe('главное меню — данные', () => {
  test('записи читаются один раз пустым входом; данные — как пример «студент»', async () => {
    const kit = new HomeWorld().withStudy(2).kit();

    const screen = await open(kit, {});

    const calls = kit.ucs.calls.filter(
      (call) => call.uc === ListOwnStudentsUcDef.name,
    );
    expect(calls).toHaveLength(1);
    expect(calls[0]?.input).toEqual({});
    expect(dataOf(screen)).toEqual(exampleData('student'));
  });

  test('записей нет — данные как пример «гость»: имя из профиля субъекта, записей нет', async () => {
    const screen = await open(new HomeWorld().kit(), {});

    expect(dataOf(screen)).toEqual(exampleData('guest'));
  });

  test.each([
    [
      'источника нет — имя из профиля субъекта',
      undefined,
      'Аскар',
      'Аскар',
      false,
    ],
    ['имя задано человеком', 'given', 'Аскар', 'Аскар', false],
    [
      'имя временное — приветствием «Без имени» не становится',
      'default',
      USER_NAME_DEFAULT,
      '',
      true,
    ],
  ] as const)('%s', async (_title, nameSource, seeded, shown, missing) => {
    const screen = await open(new HomeWorld().kit(), {
      name: seeded,
      ...(nameSource === undefined ? {} : { nameSource }),
    });

    expect(dataOf(screen)).toMatchObject({
      name: shown,
      nameMissing: missing,
    });
  });
});

describe('главное меню — отказ чтения записей', () => {
  test('отказ listOwnStudents скрывает только «Моя учёба»: экран готов, остальные двери на месте, дефекта нет', async () => {
    const kit = new HomeWorld().withStudy().kit();
    kit.ucs.answer(
      ListOwnStudentsUcDef,
      refuse(CoreErrors.SERVER_INTERNAL.make()),
    );

    const screen = await open(kit, { mentor: true });

    expect(screen.view().status).toBe('ready');
    expect(doorsOf(screen)).toEqual([
      'school',
      'courses',
      'mentoring',
      'profile',
    ]);
    expect(localsOf(screen)).toEqual(['help']);
    expect(dataOf(screen)).toMatchObject({ hasStudy: false });
    expect(kit.faults).toEqual([]);
  });
});

describe('главное меню — шаги', () => {
  test.each([
    ['school', 'schoolHub', {}],
    ['courses', 'courseCard', {}],
    ['study', 'studyHub', {}],
    ['mentoring', 'mentorStreams', { mentor: true }],
    ['profile', 'profile', {}],
  ] as const)(
    'дверь «%s» — переход на экран %s',
    async (door, screenName, person) => {
      const screen = await open(new HomeWorld().withStudy().kit(), person);

      const outcome = await act(screen, door);

      expect(outcome).toEqual(movedTo(screenName, {}));
    },
  );

  test('«Помощь» переключает показ справки туда и обратно; сначала справка закрыта', async () => {
    const screen = await open(new HomeWorld().kit(), {});
    expect(stateOf(screen)).toEqual({ help: false });

    const shown = await screen.local({ name: 'help' });
    expect(shown).toEqual({ kind: 'changed' });
    expect(stateOf(screen)).toEqual({ help: true });

    const hidden = await screen.local({ name: 'help' });
    expect(hidden).toEqual({ kind: 'changed' });
    expect(stateOf(screen)).toEqual({ help: false });
  });
});
