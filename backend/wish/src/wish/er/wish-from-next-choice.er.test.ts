import { beforeEach, describe, expect, it } from 'bun:test';
import {
  CourseModuleDef,
  GetModulePlaceUcDef,
} from '@u7-scl/domain/course/contract';
import { StudentEvents } from '@u7-scl/domain/stream/contract';
import { WishModuleDef, type WishState } from '@u7-scl/domain/wish';
import { CoreErrors, ok } from 'dmg-core';
import { type EnvelopeOf, ModuleFacades } from 'dmg-core/app';
import {
  expectErr,
  expectIdempotentReaction,
  expectOk,
  StubFacade,
  TEST_NOW,
  testAppContext,
} from 'dmg-core/testing';
import { WishRepoFake } from '../wish.repo.fake';
import { WishFromNextChoiceEr } from './wish-from-next-choice.er';

// Желание по выбору «что дальше»: какое создать или отменить — в тестах
// `WishNextChoiceDcs`; здесь — вопрос модулю курсов для «дальше» и «повторить»
// (не для «не решил»), запись изменённых желаний, сбой курса и повтор события. Фасад курсов —
// `StubFacade` по Def из домена (ARC-06).

const USER = '22222222-2222-4222-8222-222222222222';
const STREAM = '66666666-6666-4666-8666-666666666666';
const MODULE = '33333333-3333-4333-8333-333333333333';
const NEXT_MODULE = '99999999-9999-4999-8999-999999999999';
const COURSE = '44444444-4444-4444-8444-444444444444';
const CREATED = Date.UTC(2025, 7, 20, 10);

type Preference = 'wants_next' | 'wants_repeat' | 'undecided';

let wishes: WishRepoFake;
let course: StubFacade<typeof CourseModuleDef>;
let ctx: ReturnType<typeof testAppContext>;

/** Ответ курса о месте модуля: следующий модуль или его нет (последний). */
function placeAnswer(nextModuleId?: string, isFirst = true) {
  course.answer(GetModulePlaceUcDef, () =>
    ok({
      courseId: COURSE,
      isFirst,
      isLast: nextModuleId === undefined,
      ...(nextModuleId === undefined ? {} : { nextModuleId }),
    }),
  );
}

beforeEach(() => {
  wishes = new WishRepoFake();
  course = new StubFacade(CourseModuleDef);
  placeAnswer(NEXT_MODULE);
  ctx = testAppContext();
});

function makeEr() {
  const facades = new ModuleFacades([course]);
  return new WishFromNextChoiceEr(
    { app: ctx.app, facades, wishes },
    WishModuleDef,
  );
}

function chosen(
  preference: Preference,
): EnvelopeOf<typeof StudentEvents.nextPreferenceChosen> {
  const payload = {
    studentId: crypto.randomUUID(),
    userId: USER,
    streamId: STREAM,
    moduleId: MODULE,
    preference,
  };
  return {
    ...StudentEvents.nextPreferenceChosen.make(payload),
    eventId: crypto.randomUUID(),
    occurredAt: TEST_NOW,
    aggregateId: payload.studentId,
    cause: { kind: 'request', requestId: 'r-1' },
    correlationId: 'c-1',
  };
}

/** Желание прошлого выбора после этого потока — как от прежних сессий. */
const priorChoice = (moduleId: string): WishState => ({
  uuid: crypto.randomUUID(),
  userId: USER,
  target: { kind: 'module', moduleId },
  status: 'expressed',
  chosenAfterStreamId: STREAM,
  createdAt: CREATED,
  updatedAt: CREATED,
  version: 0,
});

/** Записанные желания: цель, статус и поток выбора. */
async function stored() {
  return (await wishes.findByUser(USER)).map((wish) => {
    const { target, status, chosenAfterStreamId } = wish.snapshot();
    return { target, status, chosenAfterStreamId };
  });
}

/** Что спросили у курса: UC и вход, по порядку. */
const asked = () =>
  course.received.map(({ def, input }) => ({ uc: def.name, input }));

describe('WishFromNextChoiceEr — выбор', () => {
  it('«повторить»: курс спрошен о месте модуля потока, желание — на модуль потока', async () => {
    placeAnswer(NEXT_MODULE, false);

    expectOk(await makeEr().handle(chosen('wants_repeat')));

    expect(asked()).toEqual([
      { uc: 'getModulePlace', input: { moduleId: MODULE } },
    ]);
    expect(await stored()).toEqual([
      {
        target: { kind: 'module', moduleId: MODULE },
        status: 'expressed',
        chosenAfterStreamId: STREAM,
      },
    ]);
  });

  it('«повторить» стартовый модуль курса (isFirst): желание модуля expressed, курсового желания нет', async () => {
    placeAnswer(NEXT_MODULE, true);

    expectOk(await makeEr().handle(chosen('wants_repeat')));

    expect(await stored()).toEqual([
      {
        target: { kind: 'module', moduleId: MODULE },
        status: 'expressed',
        chosenAfterStreamId: STREAM,
      },
    ]);
  });

  it('«повторить» модуль вне опубликованных курсов (место пусто) — желаний нет, записи нет', async () => {
    course.answer(GetModulePlaceUcDef, () => ok(undefined));

    expectOk(await makeEr().handle(chosen('wants_repeat')));

    expect(wishes.saved).toEqual([]);
  });

  it('«дальше»: курс спрошен о месте модуля потока, желание — на следующий', async () => {
    expectOk(await makeEr().handle(chosen('wants_next')));

    expect(asked()).toEqual([
      { uc: 'getModulePlace', input: { moduleId: MODULE } },
    ]);
    expect(await stored()).toEqual([
      {
        target: { kind: 'module', moduleId: NEXT_MODULE },
        status: 'expressed',
        chosenAfterStreamId: STREAM,
      },
    ]);
  });

  it('«дальше» после последнего модуля — желаний нет, записи нет', async () => {
    placeAnswer();

    expectOk(await makeEr().handle(chosen('wants_next')));

    expect(wishes.saved).toEqual([]);
  });

  it('«не решил» после «повторить»: желание прошлого выбора отменено', async () => {
    wishes.seed(priorChoice(MODULE));

    expectOk(await makeEr().handle(chosen('undecided')));

    expect(await stored()).toEqual([
      {
        target: { kind: 'module', moduleId: MODULE },
        status: 'cancelled',
        chosenAfterStreamId: STREAM,
      },
    ]);
    expect(asked()).toEqual([]);
  });
});

describe('WishFromNextChoiceEr — сбой и повтор', () => {
  it.each(['wants_next', 'wants_repeat'] as const)(
    'курс не ответил при выборе %s — ошибка реакции, ничего не записано',
    async (preference) => {
      course.answer(GetModulePlaceUcDef, () =>
        CoreErrors.SERVER_INTERNAL.err(),
      );

      expectErr(await makeEr().handle(chosen(preference)), 'SERVER_INTERNAL');

      expect(wishes.saved).toEqual([]);
    },
  );

  it('повтор события с новым eventId — без записей', async () => {
    const er = makeEr();
    await expectIdempotentReaction({
      event: chosen('wants_next'),
      deliver: (event) => er.handle(event),
      published: ctx.published,
      state: () => structuredClone(wishes.saved),
    });
  });
});
