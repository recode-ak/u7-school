import { describe, expect, test } from 'bun:test';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { CoreErrors, ErrorDef, err, ok } from 'dmg-core';
import { AppCodeLoaders } from 'dmg-ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { SchoolCodes } from '../open-school-codes';
import { OpenSchoolUiSetDef } from '../open-school-ui.set';
import { MENTOR_1, MENTOR_2, SCHOOL_FACTS } from './school-facts.test-kit';
import type { SchoolFacts } from './school-facts.types';
import { SchoolHubScreenDef } from './school-hub.screen';

// Код хаба школы: имена менторов — декоративная строка, её
// отсутствие или отказ чтения хаб не закрывают; действия ведут на сведения и
// отзывы, выходы `streams` и `mainMenu` закрывают сторис.

const INFO_ID = 'openSchoolUi/school/schoolInfo';
const COMMUNITY_ID = 'openSchoolUi/school/schoolCommunity';
const REVIEWS_ID = 'openSchoolUi/school/schoolReviews';
const trace = requestTrace('r-act');

const kitOf = (facts: SchoolFacts = SCHOOL_FACTS) =>
  new RuntimeKit(
    AppCodeLoaders.ofSet(OpenSchoolUiSetDef, [SchoolCodes.of(facts)]),
  );

const openHub = (kit: RuntimeKit) =>
  kit.runtime.open(SchoolHubScreenDef.at({}), RuntimeKit.options());

/** `getUsersByIds` отвечает профилями из `names` по порядку входа. */
const answerNames = (kit: RuntimeKit, names: Record<string, string>) =>
  kit.ucs.answer(GetUsersByIdsUcDef, (call) =>
    ok(
      (call.input as { userIds: string[] }).userIds
        .filter((id) => names[id] !== undefined)
        .map((id) => ({ uuid: id, name: names[id] })),
    ),
  );

const NAMES = { [MENTOR_1]: 'Алиса', [MENTOR_2]: 'Боб' };

describe('хаб школы — открытие', () => {
  test('данные из сведений школы и имена менторов, статус ready', async () => {
    const kit = kitOf();
    answerNames(kit, NAMES);

    const view = (await openHub(kit)).view();

    expect(view.status).toBe('ready');
    expect(view.data).toEqual({
      name: SCHOOL_FACTS.name,
      description: SCHOOL_FACTS.description,
      mentors: ['Алиса', 'Боб'],
    });
  });

  test('имена менторов читаются одним вызовом getUsersByIds по менторам школы', async () => {
    const kit = kitOf();
    answerNames(kit, NAMES);

    await openHub(kit);

    expect(kit.ucs.calls).toEqual([
      {
        module: 'user',
        uc: 'getUsersByIds',
        input: { userIds: [MENTOR_1, MENTOR_2] },
        requestId: 'r-open',
      },
    ]);
  });

  test('менторов у школы нет — getUsersByIds не вызывается, список менторов пуст', async () => {
    const kit = kitOf({ ...SCHOOL_FACTS, mentors: [] });

    const view = (await openHub(kit)).view();

    expect(kit.ucs.calls).toEqual([]);
    expect(view.status).toBe('ready');
    expect(view.data).toEqual({
      name: SCHOOL_FACTS.name,
      description: SCHOOL_FACTS.description,
      mentors: [],
    });
  });

  test('getUsersByIds вернул пустой список — список менторов пуст, хаб открыт', async () => {
    const kit = kitOf();
    kit.ucs.answer(GetUsersByIdsUcDef, ok([]));

    const view = (await openHub(kit)).view();

    expect(view.status).toBe('ready');
    expect((view.data as { mentors: string[] }).mentors).toEqual([]);
  });

  test('отказ getUsersByIds — хаб открыт без менторов, статус ready', async () => {
    const kit = kitOf();
    const denied = CoreErrors.ACCESS_DENIED.make({
      rule: 'allowAll',
      denyMessage: 'Профили недоступны.',
    });
    kit.ucs.answer(GetUsersByIdsUcDef, err(ErrorDef.serialize(denied)));

    const view = (await openHub(kit)).view();

    expect(view.status).toBe('ready');
    expect((view.data as { mentors: string[] }).mentors).toEqual([]);
  });
});

describe('хаб школы — действия', () => {
  const readyHub = async () => {
    const kit = kitOf();
    answerNames(kit, NAMES);
    return openHub(kit);
  };

  test('«Инфо» — moved на сведения о школе', async () => {
    const hub = await readyHub();

    const outcome = await hub.act({ action: 'info', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: INFO_ID, params: {} },
    });
  });

  test('«Отзывы» — moved на отзывы с первой страницы', async () => {
    const hub = await readyHub();

    const outcome = await hub.act({ action: 'reviews', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: REVIEWS_ID, params: { page: 0 } },
    });
  });

  test('«Сообщество» — moved на экран сообщества', async () => {
    const hub = await readyHub();

    const outcome = await hub.act({ action: 'community', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: COMMUNITY_ID, params: {} },
    });
  });

  test('«Потоки» — exited с выходом streams', async () => {
    const hub = await readyHub();

    const outcome = await hub.act({ action: 'streams', revision: 1, trace });

    expect(outcome).toEqual({ kind: 'exited', exit: 'streams' });
  });

  test('«Главное меню» — exited с выходом mainMenu', async () => {
    const hub = await readyHub();

    const outcome = await hub.act({ action: 'mainMenu', revision: 1, trace });

    expect(outcome).toEqual({ kind: 'exited', exit: 'mainMenu' });
  });
});
