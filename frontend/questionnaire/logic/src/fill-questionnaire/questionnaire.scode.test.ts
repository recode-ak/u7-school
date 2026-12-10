import { describe, expect, test } from 'bun:test';
import {
  AbandonUcDef,
  AnswerUcDef,
  DeclineInviteUcDef,
  GoBackUcDef,
  KeepAnswerUcDef,
  SkipClarificationUcDef,
  StartByInviteUcDef,
} from '@u7-scl/domain/questionnaire/contract';
import { ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  addressOf,
  EXPERIENCE,
  movedWithin,
  QUESTIONNAIRE_ID,
  QuestionnaireWorld,
  REFUSALS,
  RespondentViews,
  TOPICS,
} from '../questionnaire-world.test-kit';

// Код экрана «Анкета»: одно состояние выбирает `status` анкеты и параметр
// `intro`, действия доступны по виду вопроса, а не по отдельным экранам.
// Ответ на вопрос идёт в `answer` с кодом вопроса из данных; повтор нажатия
// отсекает ревизия, устаревшее и гонки домена перехвачены перечитыванием.
// Транзит схем и исходов пакета проверен модулем; здесь — ветки кода.

const trace = requestTrace('r-act');

const open = (
  kit: RuntimeKit,
  params: { intro?: boolean; picked?: string[] },
) => kit.runtime.open(addressOf(params), RuntimeKit.options());

type Opened = Awaited<ReturnType<typeof open>>;

/** Имена доступных и отключённых действий вида, по алфавиту: порядок Def не закрепляем. */
const namesOf = (screen: Opened) =>
  screen
    .view()
    .actions.map((action) => action.name)
    .sort();

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Параметры адреса исхода `moved`. */
const paramsOf = (outcome: unknown): Record<string, unknown> => {
  const moved = outcome as {
    kind: string;
    address: { params: Record<string, unknown> };
  };
  expect(moved.kind).toBe('moved');
  return moved.address.params;
};

/**
 * Параметры адреса после действия: переход (`moved`) несёт адрес в исходе,
 * перечитывание (`stayed`) — когда адрес не изменился. Вид исхода тест не
 * закрепляет: совпавший адрес даёт `stayed`.
 */
const addressParamsAfter = (screen: Opened, outcome: unknown) => {
  const { kind } = outcome as { kind: string };
  if (kind === 'moved') return paramsOf(outcome);
  expect(kind).toBe('stayed');
  return screen.view().address.params;
};

const CLEAN = { questionnaireId: QUESTIONNAIRE_ID };

describe('анкета — состояния и доступность действий', () => {
  test.each([
    [
      'первый одиночный вопрос — без «Пред.»',
      RespondentViews.single(),
      {},
      ['abandon', 'pick'],
    ],
    [
      'возврат к одиночному: прежний ответ — «След.» (оставить, keep) и «Пред.»',
      RespondentViews.returned(),
      {},
      ['abandon', 'keep', 'pick', 'prev'],
    ],
    [
      'множественный без отметок — «След.» скрыта',
      RespondentViews.multiple(),
      {},
      ['abandon', 'mark', 'prev'],
    ],
    [
      'множественный: отметка есть — «След.»',
      RespondentViews.multiple(),
      { picked: ['fe'] },
      ['abandon', 'mark', 'next', 'prev'],
    ],
    [
      'множественный: сняты все отметки — «След.» скрыта',
      RespondentViews.multiple(),
      { picked: [] },
      ['abandon', 'mark', 'prev'],
    ],
    [
      'возврат к множественному, отметки не правили — «След.» (оставить, keep)',
      RespondentViews.returnedMultiple(),
      {},
      ['abandon', 'keep', 'mark', 'prev'],
    ],
    [
      'возврат к множественному, набор изменён — next вместо keep',
      RespondentViews.returnedMultiple(),
      { picked: ['fe'] },
      ['abandon', 'mark', 'next', 'prev'],
    ],
    [
      'возврат к множественному, набор снова равен прежнему — keep («След. (оставить)»), а не next',
      RespondentViews.returnedMultiple(),
      { picked: ['fe', 'other'] },
      ['abandon', 'keep', 'mark', 'prev'],
    ],
    [
      'возврат к множественному, сняты все отметки — ни next, ни keep',
      RespondentViews.returnedMultiple(),
      { picked: [] },
      ['abandon', 'mark', 'prev'],
    ],
    [
      'текстовый вопрос',
      RespondentViews.text(),
      {},
      ['abandon', 'prev', 'write'],
    ],
    [
      'возврат к текстовому: прежний ответ — «След.» (оставить, keep)',
      RespondentViews.returnedText(),
      {},
      ['abandon', 'keep', 'prev', 'write'],
    ],
    [
      'шаг уточнения одиночного: только текст, «Пропустить», «Пред.», «Прервать»',
      RespondentViews.clarify(),
      {},
      ['abandon', 'prev', 'skip', 'write'],
    ],
    [
      'шаг уточнения множественного: отметки в адресе не открывают «След.»',
      RespondentViews.clarify('multiple'),
      { picked: ['fe'] },
      ['abandon', 'prev', 'skip', 'write'],
    ],
    [
      'приглашение стандартной анкеты (intro) — «Пред.» скрыта',
      RespondentViews.returned(),
      { intro: true },
      ['begin', 'reconsider'],
    ],
    [
      'приглашение Лайкерта (invited)',
      RespondentViews.invited(),
      {},
      ['accept', 'decline'],
    ],
    ['итог', RespondentViews.completed(), {}, ['finish']],
    ['закрыта', RespondentViews.abandoned(), {}, ['leave']],
  ])('%s — доступны только свои действия', async (_, view, params, names) => {
    const screen = await open(new QuestionnaireWorld(view).kit(), params);

    expect(screen.view().status).toBe('ready');
    expect(namesOf(screen)).toEqual(names);
  });

  test('вопрос: данные по виду; одно чтение getRespondentView', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.single()).kit();

    const screen = await open(kit, {});
    const data = screen.view().data as Record<string, unknown>;

    expect(data).toMatchObject({
      kind: 'standard',
      status: 'in_progress',
      question: {
        code: 'q1',
        kind: 'single',
        text: 'Какой у тебя опыт?',
        options: [...EXPERIENCE],
        index: 1,
        total: 3,
      },
    });
    expect('marks' in data).toBe(false);
    expect(callsOf(kit, 'getRespondentView').map((call) => call.input)).toEqual(
      [{ questionnaireId: QUESTIONNAIRE_ID }],
    );
  });

  test('приглашение и итог несут свои тексты в данных', async () => {
    const invited = await open(
      new QuestionnaireWorld(RespondentViews.invited()).kit(),
      {},
    );
    const done = await open(
      new QuestionnaireWorld(RespondentViews.completed()).kit(),
      {},
    );

    expect(invited.view().data).toMatchObject({
      status: 'invited',
      kind: 'likert',
      inviteText: 'Оцени работу коллеги, пожалуйста',
      whyText: 'Это помогает ему расти',
    });
    expect(done.view().data).toMatchObject({
      status: 'completed',
      completionText: 'Спасибо за ответы!',
    });
  });
});

describe('анкета — данные: строки вариантов с отметкой (D-UI-159)', () => {
  type Row = { code: string; label: string; line: string; chosen: boolean };
  const dataOf = async (
    view: ReturnType<typeof RespondentViews.single>,
    params: { picked?: string[] } = {},
  ) => {
    const screen = await open(new QuestionnaireWorld(view).kit(), params);
    return screen.view().data as {
      picks?: Row[];
      marks?: Row[];
      question?: Record<string, unknown>;
    };
  };
  /** Коды отмеченных строк. */
  const chosen = (rows: readonly Row[] | undefined) =>
    (rows ?? []).filter((row) => row.chosen).map((row) => row.code);

  test('одиночный: picks — варианты, отмечен прежний ответ; без ответа отмеченного нет; marks нет', async () => {
    const returned = await dataOf(RespondentViews.returned());
    const first = await dataOf(RespondentViews.single());

    expect(chosen(returned.picks)).toEqual(['other']);
    expect(chosen(first.picks)).toEqual([]);
    expect(first.picks?.map((row) => row.code)).toEqual(
      EXPERIENCE.map((option) => option.code),
    );
    expect('marks' in returned).toBe(false);
  });

  test('множественный: отмечены отметки адреса, а без них — прежний ответ; пустой picked — «сняли все», а не прежний ответ', async () => {
    const marked = await dataOf(RespondentViews.multiple(), {
      picked: ['fe', 'ops'],
    });
    const none = await dataOf(RespondentViews.multiple());
    const kept = await dataOf(RespondentViews.returnedMultiple());
    const changed = await dataOf(RespondentViews.returnedMultiple(), {
      picked: ['be'],
    });
    const cleared = await dataOf(RespondentViews.returnedMultiple(), {
      picked: [],
    });

    expect(chosen(marked.marks)).toEqual(['fe', 'ops']);
    expect(chosen(none.marks)).toEqual([]);
    expect(chosen(kept.marks)).toEqual(['fe', 'other']);
    expect(chosen(changed.marks)).toEqual(['be']);
    expect(chosen(cleared.marks)).toEqual([]);
    expect('picks' in marked).toBe(false);
  });

  test('line: у отмеченного варианта с уточнением — «Подпись: «уточнение»», у снятого и прочих — подпись', async () => {
    const lineOf = (rows: readonly Row[] | undefined, code: string) =>
      rows?.find((row) => row.code === code)?.line;
    const returned = await dataOf(RespondentViews.returned());
    const kept = await dataOf(RespondentViews.returnedMultiple());
    const unmarked = await dataOf(RespondentViews.returnedMultiple(), {
      picked: ['fe'],
    });

    expect(lineOf(returned.picks, 'other')).toBe('Другое: «Telegram-канал»');
    expect(lineOf(kept.marks, 'other')).toBe('Другое: «Rust»');
    expect(lineOf(kept.marks, 'fe')).toBe(
      kept.marks?.find((row) => row.code === 'fe')?.label,
    );
    expect(lineOf(unmarked.marks, 'other')).toBe('Другое');
  });

  test('текстовый: строк нет, даже с прежним ответом', async () => {
    const data = await dataOf(RespondentViews.returnedText());

    expect('picks' in data).toBe(false);
    expect('marks' in data).toBe(false);
  });

  test('множественный: marks — варианты вопроса в порядке вопроса, подписи как есть', async () => {
    const data = await dataOf(RespondentViews.multiple(), {
      picked: ['ops', 'fe'],
    });

    expect(data.marks?.map(({ code, label }) => ({ code, label }))).toEqual(
      TOPICS.map((option) => ({ ...option })),
    );
  });
});

describe('анкета — выбор одним нажатием', () => {
  test('нажатие — один answer с кодом вопроса из данных, перечитывание (stayed)', async () => {
    const world = new QuestionnaireWorld(RespondentViews.single());
    const kit = world.kit();
    kit.ucs.answer(AnswerUcDef, () => {
      world.show(RespondentViews.multiple());
      return ok({});
    });
    const screen = await open(kit, {});

    const outcome = await screen.act({
      action: 'pick',
      input: { code: 'mid' },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'answer').map((call) => call.input)).toEqual([
      { questionnaireId: QUESTIONNAIRE_ID, questionCode: 'q1', answer: 'mid' },
    ]);
    expect(screen.view().data).toMatchObject({ question: { code: 'q2' } });
  });

  test('гонка домена (вопрос уже не текущий) перехвачена: экран перечитан, отказа нет', async () => {
    const world = new QuestionnaireWorld(RespondentViews.single());
    const kit = world.kit();
    kit.ucs.answer(AnswerUcDef, () => {
      world.show(RespondentViews.completed());
      return REFUSALS.notCurrent();
    });
    const screen = await open(kit, {});

    const outcome = await screen.act({
      action: 'pick',
      input: { code: 'mid' },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toMatchObject({ status: 'completed' });
    expect(callsOf(kit, 'getRespondentView')).toHaveLength(2);
  });
});

describe('анкета — множественный выбор', () => {
  const mark = (kit: RuntimeKit, params: { picked?: string[] }, code: string) =>
    open(kit, params).then((screen) =>
      screen.act({ action: 'mark', input: { code }, revision: 1, trace }),
    );

  test('отметка — переход на тот же экран с переключённым выбором, answer не вызван', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.multiple()).kit();

    expect(paramsOf(await mark(kit, { picked: ['fe', 'be'] }, 'fe'))).toEqual({
      ...CLEAN,
      picked: ['be'],
    });
    expect(paramsOf(await mark(kit, {}, 'ops'))).toEqual({
      ...CLEAN,
      picked: ['ops'],
    });
    expect(callsOf(kit, 'answer')).toEqual([]);
  });

  test('снята последняя отметка — picked: [] сохраняется в адресе, а не пропадает', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.multiple()).kit();

    const outcome = await mark(kit, { picked: ['fe'] }, 'fe');

    expect(paramsOf(outcome)).toStrictEqual({ ...CLEAN, picked: [] });
  });

  test('возврат к вопросу: первая отметка идёт от прежнего ответа, а не от пустого набора', async () => {
    const kit = new QuestionnaireWorld(
      RespondentViews.returnedMultiple(),
    ).kit();

    expect(paramsOf(await mark(kit, {}, 'ops'))).toEqual({
      ...CLEAN,
      picked: ['fe', 'ops', 'other'],
    });
    expect(paramsOf(await mark(kit, {}, 'fe'))).toEqual({
      ...CLEAN,
      picked: ['other'],
    });
    expect(callsOf(kit, 'answer')).toEqual([]);
  });

  test('«След.» с отметками — один answer с массивом кодов, переход на экран без отметок', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.multiple()).kit();
    kit.ucs.answer(AnswerUcDef, ok({}));
    const screen = await open(kit, { picked: ['fe', 'be'] });

    const outcome = await screen.act({ action: 'next', revision: 1, trace });

    expect(outcome).toEqual(movedWithin({}));
    expect(callsOf(kit, 'answer').map((call) => call.input)).toEqual([
      {
        questionnaireId: QUESTIONNAIRE_ID,
        questionCode: 'q2',
        answer: ['fe', 'be'],
      },
    ]);
  });

  test('гонка домена на «След.» перехвачена: экран открывается заново, отказа нет', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.multiple()).kit();
    kit.ucs.answer(AnswerUcDef, REFUSALS.notCurrent());
    const screen = await open(kit, { picked: ['fe'] });

    const outcome = await screen.act({ action: 'next', revision: 1, trace });

    expect(outcome).toEqual(movedWithin({}));
    expect(callsOf(kit, 'answer')).toHaveLength(1);
  });
});

describe('анкета — оставить прежний ответ', () => {
  test.each([
    ['одиночный', RespondentViews.returned(), {}, 'q2'],
    [
      'множественный, набор снова равен прежнему',
      RespondentViews.returnedMultiple(),
      { picked: ['fe', 'other'] },
      'q2',
    ],
    ['текстовый', RespondentViews.returnedText(), {}, 'q3'],
  ])(
    '%s: один keepAnswer с кодом вопроса из данных, answer не вызван, адрес без отметок',
    async (_, view, params, questionCode) => {
      const world = new QuestionnaireWorld(view);
      const kit = world.kit();
      kit.ucs.answer(KeepAnswerUcDef, () => {
        world.show(RespondentViews.completed());
        return ok({});
      });
      const screen = await open(kit, params);

      const outcome = await screen.act({ action: 'keep', revision: 1, trace });

      expect(addressParamsAfter(screen, outcome)).toStrictEqual(CLEAN);
      expect(callsOf(kit, 'keepAnswer').map((call) => call.input)).toEqual([
        { questionnaireId: QUESTIONNAIRE_ID, questionCode },
      ]);
      expect(callsOf(kit, 'answer')).toEqual([]);
    },
  );
});

describe('анкета — назад к предыдущему вопросу', () => {
  test('«Пред.» — один goBack с кодом вопроса из данных; отметки адреса отброшены', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.multiple()).kit();
    kit.ucs.answer(GoBackUcDef, ok({}));
    const screen = await open(kit, { picked: ['fe'] });

    const outcome = await screen.act({ action: 'prev', revision: 1, trace });

    expect(paramsOf(outcome)).toStrictEqual(CLEAN);
    expect(callsOf(kit, 'goBack').map((call) => call.input)).toEqual([
      { questionnaireId: QUESTIONNAIRE_ID, questionCode: 'q2' },
    ]);
  });
});

describe('анкета — уточнение к выбору', () => {
  test('«Пропустить» — один skipClarification с кодом вопроса, answer не вызван, адрес без отметок', async () => {
    const world = new QuestionnaireWorld(RespondentViews.clarify('multiple'));
    const kit = world.kit();
    kit.ucs.answer(SkipClarificationUcDef, ok({}));
    const screen = await open(kit, { picked: ['fe'] });

    const outcome = await screen.act({ action: 'skip', revision: 1, trace });

    expect(paramsOf(outcome)).toStrictEqual(CLEAN);
    expect(callsOf(kit, 'skipClarification').map((call) => call.input)).toEqual(
      [{ questionnaireId: QUESTIONNAIRE_ID, questionCode: 'q2' }],
    );
    expect(callsOf(kit, 'answer')).toEqual([]);
  });
});

describe('анкета — гонки навигации и уточнения', () => {
  /** Действие, его UC, вид, где оно доступно, и отказ домена, который перехватывается. */
  const CASES = [
    [
      'prev',
      GoBackUcDef,
      RespondentViews.multiple,
      REFUSALS.noPrevious,
      'noPrevious',
    ],
    [
      'keep',
      KeepAnswerUcDef,
      RespondentViews.returned,
      REFUSALS.noAnswer,
      'noAnswer',
    ],
    [
      'skip',
      SkipClarificationUcDef,
      RespondentViews.clarify,
      REFUSALS.notPending,
      'notPending',
    ],
  ] as const;

  test.each(CASES)(
    '«%s», отказ «%s»: домен перехвачен — экран перечитан, отказа человеку нет',
    async (action, uc, view, refusal) => {
      const kit = new QuestionnaireWorld(view()).kit();
      kit.ucs.answer(uc, refusal());
      const screen = await open(kit, {});

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(callsOf(kit, 'getRespondentView')).toHaveLength(2);
    },
  );
});

describe('анкета — текстовый ответ', () => {
  const textWorld = async () => {
    const world = new QuestionnaireWorld(RespondentViews.text());
    const kit = world.kit();
    return { world, kit, screen: await open(kit, {}) };
  };

  test('«Ответить» — один answer с текстом и кодом вопроса, перечитывание (stayed)', async () => {
    const { kit, screen } = await textWorld();
    kit.ucs.answer(AnswerUcDef, ok({}));

    const outcome = await screen.act({
      action: 'write',
      input: { text: 'Люблю JavaScript' },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'answer').map((call) => call.input)).toEqual([
      {
        questionnaireId: QUESTIONNAIRE_ID,
        questionCode: 'q3',
        answer: 'Люблю JavaScript',
      },
    ]);
  });

  test('недопустимый текст (INVALID_ANSWER) — отказ у поля text: человек правит ответ, экран не перечитывается', async () => {
    const { kit, screen } = await textWorld();
    kit.ucs.answer(AnswerUcDef, REFUSALS.invalidAnswer());

    const outcome = await screen.act({
      action: 'write',
      input: { text: '   ' },
      revision: 1,
      trace,
    });

    expect(outcome).toMatchObject({
      kind: 'refused',
      refusal: {
        code: 'QUESTIONNAIRE_INVALID_ANSWER',
        caught: true,
        field: 'text',
      },
    });
    expect(callsOf(kit, 'getRespondentView')).toHaveLength(1);
  });

  test('вопрос уже не текущий — перехвачено, экран перечитан', async () => {
    const { kit, world, screen } = await textWorld();
    kit.ucs.answer(AnswerUcDef, () => {
      world.show(RespondentViews.abandoned());
      return REFUSALS.notCurrent();
    });

    const outcome = await screen.act({
      action: 'write',
      input: { text: 'Люблю JavaScript' },
      revision: 1,
      trace,
    });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getRespondentView')).toHaveLength(2);
  });
});

describe('анкета — приглашение стандартной анкеты', () => {
  test('«Начать анкету» — переход на тот же экран без intro, UC нет', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.single()).kit();
    const screen = await open(kit, { intro: true });

    const outcome = await screen.act({ action: 'begin', revision: 1, trace });

    expect(outcome).toEqual(movedWithin({}));
    expect(kit.ucs.names()).toEqual(['getRespondentView']);
  });
});

describe('анкета — приглашение Лайкерта', () => {
  test('«Начать» — startByInvite, перечитывание: вместо приглашения первый вопрос шкалы', async () => {
    const world = new QuestionnaireWorld(RespondentViews.invited());
    const kit = world.kit();
    kit.ucs.answer(StartByInviteUcDef, () => {
      world.show(RespondentViews.scale());
      return ok({});
    });
    const screen = await open(kit, {});

    const outcome = await screen.act({ action: 'accept', revision: 1, trace });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'startByInvite').map((call) => call.input)).toEqual([
      { questionnaireId: QUESTIONNAIRE_ID },
    ]);
    expect(namesOf(screen)).toEqual(['abandon', 'pick']);
  });
});

describe('анкета — подтверждаемые действия', () => {
  /** Действие, выход, вид и адрес экрана, UC действия. */
  const CASES = [
    [
      'reconsider',
      'reconsidered',
      RespondentViews.single(),
      { intro: true },
      AbandonUcDef,
    ],
    ['decline', 'skipped', RespondentViews.invited(), {}, DeclineInviteUcDef],
    ['abandon', 'abandoned', RespondentViews.single(), {}, AbandonUcDef],
  ] as const;

  test.each(CASES)(
    '«%s»: сначала подтверждение, UC не вызван (выход «%s»)',
    async (action, _exit, view, params, uc) => {
      const kit = new QuestionnaireWorld(view).kit();
      const screen = await open(kit, params);

      const asked = await screen.act({ action, revision: 1, trace });

      expect(asked).toMatchObject({ kind: 'confirm' });
      expect(callsOf(kit, uc.name)).toEqual([]);
    },
  );

  test.each(CASES)(
    '«%s» подтверждено — UC с анкетой, выход «%s»',
    async (action, exit, view, params, uc) => {
      const kit = new QuestionnaireWorld(view).kit();
      kit.ucs.answer(uc, ok({}));
      const screen = await open(kit, params);

      const outcome = await screen.act({
        action,
        revision: 1,
        confirmed: true,
        trace,
      });

      expect(outcome).toEqual({ kind: 'exited', exit });
      expect(callsOf(kit, uc.name).map((call) => call.input)).toEqual([
        { questionnaireId: QUESTIONNAIRE_ID },
      ]);
    },
  );

  test.each([
    [
      'reconsider',
      RespondentViews.single(),
      { intro: true },
      AbandonUcDef,
      REFUSALS.notActive,
    ],
    ['abandon', RespondentViews.single(), {}, AbandonUcDef, REFUSALS.notActive],
    [
      'decline',
      RespondentViews.invited(),
      {},
      DeclineInviteUcDef,
      REFUSALS.notInvited,
    ],
  ] as const)(
    '«%s»: анкета уже закрыта или не приглашена — перехвачено, экран перечитан',
    async (action, view, params, uc, refusal) => {
      const world = new QuestionnaireWorld(view);
      const kit = world.kit();
      kit.ucs.answer(uc, () => {
        world.show(RespondentViews.abandoned());
        return refusal();
      });
      const screen = await open(kit, params);

      const outcome = await screen.act({
        action,
        revision: 1,
        confirmed: true,
        trace,
      });

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(screen.view().data).toMatchObject({ status: 'abandoned' });
    },
  );

  test('«Начать» приглашения: анкета уже не приглашена — перехвачено, экран перечитан', async () => {
    const world = new QuestionnaireWorld(RespondentViews.invited());
    const kit = world.kit();
    kit.ucs.answer(StartByInviteUcDef, () => {
      world.show(RespondentViews.scale());
      return REFUSALS.notInvited();
    });
    const screen = await open(kit, {});

    const outcome = await screen.act({ action: 'accept', revision: 1, trace });

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(namesOf(screen)).toEqual(['abandon', 'pick']);
  });
});

describe('анкета — выходы без UC', () => {
  test.each([
    ['finish', RespondentViews.completed(), 'completed'],
    ['leave', RespondentViews.abandoned(), 'abandoned'],
  ])('«%s» — выход «%s», UC не вызван', async (action, view, exit) => {
    const kit = new QuestionnaireWorld(view).kit();
    const screen = await open(kit, {});

    const outcome = await screen.act({ action, revision: 1, trace });

    expect(outcome).toEqual({ kind: 'exited', exit });
    expect(kit.ucs.names()).toEqual(['getRespondentView']);
  });
});
