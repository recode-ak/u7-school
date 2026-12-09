import { describe, expect, test } from 'bun:test';
import { ListOwnStudentsUcDef } from '@u7-scl/domain/stream/contract';
import { movedTo } from '@u7-scl/fe-app/testing';
import { HomeMenuScreenDef } from '@u7-scl/ui';
import { CoreErrors } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  HomeWorld,
  type PersonSeed,
  personOf,
  refuse,
  subjectContext,
} from '../home-world.test-kit';

// Код экрана «Главное меню»: четыре двери и справка. «Школа» и «Курсы» — всем;
// «Моя учёба» — по данным: у человека есть записи студента (`listOwnStudents`,
// отказ чтения скрывает только её); «Менторинг» — по
// субъекту: ментор школы или админ (показ, не защита — защита в UC, D-UI-29).
// «Помощь» — локальное действие: переключает `state.help`, всегда доступно.
// Субъекта нет — состав гостя, имя пустое, броска нет.

const trace = requestTrace('r-act');

type Data = { name: string; hasStudy: boolean };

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

const stateOf = (screen: Opened) => screen.view().state as { help: boolean };

const act = (screen: Opened, action: string) =>
  screen.act({ action, revision: 1, trace });

describe('главное меню — состав дверей по человеку', () => {
  test.each([
    ['гость', {}, false, ['school', 'courses']],
    ['студент (запись есть)', {}, true, ['school', 'courses', 'study']],
    [
      'ментор школы',
      { mentor: true },
      false,
      ['school', 'courses', 'mentoring'],
    ],
    ['админ', { admin: true }, false, ['school', 'courses', 'mentoring']],
  ] as const)('%s — состав дверей', async (_title, person, studies, doors) => {
    const kit = (studies ? new HomeWorld().withStudy() : new HomeWorld()).kit();

    const screen = await open(kit, person);

    expect(screen.view().status).toBe('ready');
    expect(doorsOf(screen)).toEqual([...doors]);
  });

  test('человека нет (субъект не определён) — состав гостя, имя пустое, без отказа', async () => {
    const screen = await open(new HomeWorld().kit(), undefined);

    expect(screen.view().status).toBe('ready');
    expect(doorsOf(screen)).toEqual(['school', 'courses']);
    expect(dataOf(screen)).toEqual({ name: '', hasStudy: false });
  });
});

describe('главное меню — данные', () => {
  test('имя берётся из профиля субъекта', async () => {
    const screen = await open(new HomeWorld().kit(), { name: 'Аскар' });

    expect(dataOf(screen).name).toBe('Аскар');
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
    expect(doorsOf(screen)).toEqual(['school', 'courses', 'mentoring']);
    expect(dataOf(screen)).toMatchObject({ hasStudy: false });
    expect(kit.faults).toEqual([]);
  });
});

describe('главное меню — шаги', () => {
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

describe('главное меню — двери без параметров', () => {
  test.each([
    ['school', movedTo('schoolHub', {})],
    ['courses', movedTo('courseCard', {})],
    ['study', movedTo('studyHub', {})],
    ['mentoring', movedTo('mentorStreams', {})],
  ] as const)('дверь «%s» → экран', async (action, expected) => {
    const screen = await open(new HomeWorld().withStudy().kit(), {
      mentor: true,
    });

    expect(await act(screen, action)).toEqual(expected);
  });
});
