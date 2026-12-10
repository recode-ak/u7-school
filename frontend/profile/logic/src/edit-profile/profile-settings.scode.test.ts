import { describe, expect, test } from 'bun:test';
import { ProfileSettingsScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { OWNER, ProfileWorld, subjectContext } from '../profile-world.test-kit';
import { TimeZoneChoices } from '../time-zone-choices';

// Код экрана «Настройки»: зона человека из его записи — значение, метка и
// смещение от UTC сейчас (метки и смещения считает `TimeZoneChoices`, вид
// слов не знает). Зоны нет — полей в данных нет; зона вне списка
// показывается своим именем. «Сбросить» видна, только пока зона задана.
// Выбор города, своя зона и сброс зовут `setTimeZone` и остаются на этом же
// экране: он перечитывается и показывает новую зону. Зоны тестов — без
// перехода на летнее время: смещение не зависит от дня прогона.

const trace = requestTrace('r-act');

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    ProfileSettingsScreenDef.at({}),
    RuntimeKit.options(subjectContext(OWNER)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Ответ о действии из вида: скрытого в виде нет. */
const answerOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name)
    ?.availability ?? {
    kind: 'hidden',
  };

describe('настройки — данные о зоне', () => {
  test('запись читается по субъекту; зона из списка — значение и метка', async () => {
    const kit = new ProfileWorld().withPerson({ timeZone: 'Asia/Oral' }).kit();

    const screen = await open(kit);

    expect(callsOf(kit, 'getUser').map((call) => call.input)).toEqual([
      { uuid: OWNER },
    ]);
    expect(screen.view().data).toStrictEqual({
      timeZone: 'Asia/Oral',
      zoneLabel: TimeZoneChoices.labelOf('Asia/Oral'),
      zoneOffset: 'UTC+5',
    });
  });

  test('зона не задана — полей в данных нет', async () => {
    const screen = await open(new ProfileWorld().kit());

    expect(screen.view().data).toStrictEqual({});
  });

  test('зона вне списка — метка совпадает с именем зоны', async () => {
    const kit = new ProfileWorld().withPerson({ timeZone: 'Asia/Dubai' }).kit();

    const screen = await open(kit);

    expect(screen.view().data).toStrictEqual({
      timeZone: 'Asia/Dubai',
      zoneLabel: 'Asia/Dubai',
      zoneOffset: 'UTC+4',
    });
  });
});

describe('настройки — действия', () => {
  test.each([
    [
      'зона задана — «По зоне школы» доступна',
      'Asia/Oral',
      { kind: 'available' },
    ],
    ['зоны нет — «По зоне школы» скрыта', undefined, { kind: 'hidden' }],
  ] as const)('%s', async (_title, timeZone, answer) => {
    const kit = new ProfileWorld()
      .withPerson(timeZone === undefined ? {} : { timeZone })
      .kit();

    const screen = await open(kit);

    expect(answerOf(screen, 'resetZone')).toEqual(answer);
  });

  test('варианты поля зоны — список TimeZoneChoices: города со смещением', async () => {
    const screen = await open(new ProfileWorld().kit());

    const field = screen
      .view()
      .actions.find((action) => action.name === 'setZone')
      ?.fields.find((one) => one.name === 'timeZone');

    expect(field?.choices?.map((choice) => choice.value)).toEqual(
      TimeZoneChoices.list(Date.now()).map((choice) => choice.value),
    );
    expect(field?.choices?.[0]).toEqual({
      value: 'Asia/Oral',
      label: 'Уральск (UTC+5)',
    });
  });

  test('своя зона — setTimeZone с введённым именем, экран тот же', async () => {
    const kit = new ProfileWorld().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'customZone',
      input: { timeZone: ' Asia/Dubai ' },
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'setTimeZone').map((call) => call.input)).toEqual([
      { timeZone: 'Asia/Dubai' },
    ]);
    expect(outcome).toMatchObject({ kind: 'stayed' });
  });

  test('своя зона: неизвестное имя — замечание у поля, UC не зван', async () => {
    const kit = new ProfileWorld().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'customZone',
      input: { timeZone: 'Mars/Olympus' },
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'rejected',
      issues: [{ field: 'timeZone' }],
    });
    expect(callsOf(kit, 'setTimeZone')).toEqual([]);
  });

  test('выбор зоны — setTimeZone с { timeZone }, экран тот же', async () => {
    const kit = new ProfileWorld().kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'setZone',
      input: { timeZone: 'Europe/Berlin' },
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'setTimeZone').map((call) => call.input)).toEqual([
      { timeZone: 'Europe/Berlin' },
    ]);
    expect(outcome).toMatchObject({ kind: 'stayed' });
  });

  test('сброс — setTimeZone с пустым входом, экран тот же', async () => {
    const kit = new ProfileWorld().withPerson({ timeZone: 'Asia/Oral' }).kit();
    const screen = await open(kit);

    const outcome = await screen.act({
      action: 'resetZone',
      revision: 1,
      trace,
    });

    expect(callsOf(kit, 'setTimeZone').map((call) => call.input)).toStrictEqual(
      [{}],
    );
    expect(outcome).toMatchObject({ kind: 'stayed' });
  });
});
