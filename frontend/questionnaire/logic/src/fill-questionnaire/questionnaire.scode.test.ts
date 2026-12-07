import { describe, expect, test } from 'bun:test';
import {
  AbandonUcDef,
  AnswerUcDef,
  DeclineInviteUcDef,
  StartByInviteUcDef,
} from '@u7-scl/domain/questionnaire/contract';
import { ok } from 'dmg-core';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  addressOf,
  EXPERIENCE,
  movedTo,
  QUESTIONNAIRE_ID,
  QuestionnaireWorld,
  REFUSALS,
  RespondentViews,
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

const actionOf = (screen: Opened, name: string) =>
  screen.view().actions.find((action) => action.name === name);

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

/** Текст подтверждения: подпись и описание вместе — слова автор вправе уточнить. */
const confirmText = (outcome: { label?: string; description?: string }) =>
  `${outcome.label} ${outcome.description}`;

/** Параметры адреса исхода `moved`. */
const paramsOf = (outcome: unknown): Record<string, unknown> => {
  const moved = outcome as {
    kind: string;
    address: { params: Record<string, unknown> };
  };
  expect(moved.kind).toBe('moved');
  return moved.address.params;
};

describe('анкета — состояния и доступность действий', () => {
  test.each([
    ['одиночный вопрос', RespondentViews.single(), {}, ['abandon', 'pick']],
    [
      'множественный вопрос',
      RespondentViews.multiple(),
      {},
      ['abandon', 'mark', 'next'],
    ],
    ['текстовый вопрос', RespondentViews.text(), {}, ['abandon', 'write']],
    [
      'приглашение стандартной анкеты (intro)',
      RespondentViews.single(),
      { intro: true },
      ['begin', 'reconsider'],
    ],
    [
      'приглашение Лайкерта (invited)',
      RespondentViews.invited(),
      {},
      ['accept', 'decline'],
    ],
    ['шкала Лайкерта', RespondentViews.scale(), {}, ['abandon', 'pick']],
    ['итог', RespondentViews.completed(), {}, ['finish']],
    ['закрыта', RespondentViews.abandoned(), {}, ['leave']],
  ])('%s — доступны только свои действия', async (_, view, params, names) => {
    const screen = await open(new QuestionnaireWorld(view).kit(), params);

    expect(screen.view().status).toBe('ready');
    expect(namesOf(screen)).toEqual(names);
  });

  test('вопрос: данные по виду, кроме предупреждения отмены; одно чтение getRespondentView', async () => {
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
    expect('cancelWarning' in data).toBe(false);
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

describe('анкета — выбор одним нажатием', () => {
  test.each([
    ['одиночный вопрос', RespondentViews.single(), 'q1', 'mid'],
    ['шкала Лайкерта', RespondentViews.scale(), 'm1', '4'],
  ])(
    '%s: нажатие — один answer с кодом вопроса из данных, перечитывание (stayed)',
    async (_, view, questionCode, code) => {
      const world = new QuestionnaireWorld(view);
      const kit = world.kit();
      kit.ucs.answer(AnswerUcDef, () => {
        world.show(RespondentViews.multiple());
        return ok({});
      });
      const screen = await open(kit, {});

      const outcome = await screen.act({
        action: 'pick',
        input: { code },
        revision: 1,
        trace,
      });

      expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
      expect(callsOf(kit, 'answer').map((call) => call.input)).toEqual([
        { questionnaireId: QUESTIONNAIRE_ID, questionCode, answer: code },
      ]);
      expect(screen.view().data).toMatchObject({ question: { code: 'q2' } });
    },
  );

  test.each([
    ['вопрос уже не текущий', REFUSALS.notCurrent],
    ['анкета не в работе', REFUSALS.notInProgress],
    ['недопустимый ответ (только при дефекте)', REFUSALS.invalidAnswer],
  ])(
    'гонка домена «%s» перехвачена: экран перечитан, отказа нет',
    async (_, refusal) => {
      const world = new QuestionnaireWorld(RespondentViews.single());
      const kit = world.kit();
      kit.ucs.answer(AnswerUcDef, () => {
        world.show(RespondentViews.completed());
        return refusal();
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
    },
  );
});

describe('анкета — множественный выбор', () => {
  test('данные: строки отметок — варианты вопроса, отмеченные с «✅ »', async () => {
    const screen = await open(
      new QuestionnaireWorld(RespondentViews.multiple()).kit(),
      { picked: ['ops', 'fe'] },
    );
    const marks = [
      { code: 'fe', label: '✅ Фронтенд' },
      { code: 'be', label: 'Бэкенд' },
      { code: 'ops', label: '✅ DevOps' },
    ];

    expect(screen.view().data).toMatchObject({ marks });
  });

  test('отметка — переход на тот же экран с переключённым выбором, answer не вызван; снята последняя — ключа picked нет', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.multiple()).kit();
    const mark = (picked: string[]) =>
      open(kit, { picked }).then((screen) =>
        screen.act({
          action: 'mark',
          input: { code: 'fe' },
          revision: 1,
          trace,
        }),
      );

    expect(paramsOf(await mark(['fe', 'be']))).toStrictEqual({
      questionnaireId: QUESTIONNAIRE_ID,
      picked: ['be'],
    });
    expect(paramsOf(await mark(['fe']))).toStrictEqual({
      questionnaireId: QUESTIONNAIRE_ID,
    });
    expect(callsOf(kit, 'answer')).toEqual([]);
  });

  test('«След.» до первой отметки отключена', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.multiple()).kit();
    const screen = await open(kit, {});

    expect(actionOf(screen, 'next')?.availability.kind).toBe('disabled');
  });

  test('«След.» с отметками — один answer с массивом кодов, переход на экран без отметок', async () => {
    const kit = new QuestionnaireWorld(RespondentViews.multiple()).kit();
    kit.ucs.answer(AnswerUcDef, ok({}));
    const screen = await open(kit, { picked: ['fe', 'be'] });

    expect(actionOf(screen, 'next')?.availability).toEqual({
      kind: 'available',
    });
    const outcome = await screen.act({ action: 'next', revision: 1, trace });

    expect(outcome).toEqual(movedTo({}));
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

    expect(outcome).toEqual(movedTo({}));
    expect(callsOf(kit, 'answer')).toHaveLength(1);
  });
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

    expect(outcome).toEqual(movedTo({}));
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
  /** Действие, выход, слова текста подтверждения, вид и адрес экрана, UC действия. */
  const CASES = [
    [
      'reconsider',
      'reconsidered',
      'не запишется',
      RespondentViews.single(),
      { intro: true },
      AbandonUcDef,
    ],
    [
      'decline',
      'skipped',
      'Пропустить',
      RespondentViews.invited(),
      {},
      DeclineInviteUcDef,
    ],
    [
      'abandon',
      'abandoned',
      'не закрепится',
      RespondentViews.single(),
      {},
      AbandonUcDef,
    ],
  ] as const;

  test.each(CASES)(
    '«%s» без подтверждения — confirm (выход «%s» не наступил), UC не вызван',
    async (action, _exit, words, view, params, uc) => {
      const kit = new QuestionnaireWorld(view).kit();
      const screen = await open(kit, params);

      const outcome = await screen.act({ action, revision: 1, trace });

      expect(outcome.kind).toBe('confirm');
      expect(confirmText(outcome as never)).toContain(words);
      expect(callsOf(kit, uc.name)).toEqual([]);
    },
  );

  test.each(CASES)(
    '«%s» подтверждено — UC с анкетой, выход «%s»',
    async (action, exit, _words, view, params, uc) => {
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
