import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { QuestionnaireAr } from './questionnaire.ar';
import {
  clarifyPool,
  jumpPool,
  likertInput,
  likertPool,
  mixedPool,
  QUESTIONNAIRE,
  simplePool,
  stored,
  T0,
} from './questionnaire.fixture';
import type { AnswerVo } from './questionnaire.state';
import { RespondentViewSchema } from './questionnaire.types';

// Контракт `respondentView()`: плоский ответ «под сценарий»
// для экрана респондента. `view()` базы — состояние — не трогается. В виде нет
// `answers`, `ownerInfo`, `currentQuestionCode`; необязательные тексты
// пула без ключа, если не заданы; `question` — только при `in_progress`.

const at = (n: number) => T0 + n * 1000;
const restore = (
  status: Parameters<typeof stored>[0],
  extra: Parameters<typeof stored>[1] = {},
) =>
  QuestionnaireAr.restore(
    stored(status, {
      abandonReason: status === 'abandoned' ? 'timeout' : undefined,
      ...extra,
    }),
  );
describe('respondentView — in_progress', () => {
  it('одиночный выбор: верх, тексты пула и вопрос с прогрессом', () => {
    expect(restore('in_progress').respondentView()).toStrictEqual({
      questionnaireId: QUESTIONNAIRE,
      kind: 'standard',
      status: 'in_progress',
      inviteText: 'Приглашаем пройти опрос',
      whyText: 'Это улучшит твои метрики',
      question: {
        code: 'q1',
        kind: 'single',
        text: 'Вопрос q1',
        options: [
          { code: 'yes', label: 'Да' },
          { code: 'no', label: 'Нет' },
        ],
        index: 1,
        total: 2,
      },
    });
  });

  it('множественный выбор: kind multiple, прогресс по маршруту', () => {
    const ar = restore('in_progress', {
      questionPool: mixedPool(),
      currentQuestionCode: 'q2',
      answers: [{ questionCode: 'q1', answerCode: 'yes', answeredAt: T0 }],
    });
    expect(ar.respondentView()).toStrictEqual({
      questionnaireId: QUESTIONNAIRE,
      kind: 'standard',
      status: 'in_progress',
      inviteText: 'Приглашаем пройти опрос',
      question: {
        code: 'q2',
        kind: 'multiple',
        text: 'Что интересно?',
        options: [
          { code: 'fe', label: 'Фронтенд' },
          { code: 'be', label: 'Бэкенд' },
        ],
        index: 2,
        total: 3,
        hasPrevious: true,
      },
    });
  });

  it('текстовый вопрос: kind text, options пуст', () => {
    const ar = restore('in_progress', {
      questionPool: mixedPool(),
      currentQuestionCode: 'q3',
      answers: [
        { questionCode: 'q1', answerCode: 'yes', answeredAt: T0 },
        { questionCode: 'q2', answerCode: 'fe', answeredAt: T0 },
      ],
    });
    expect(ar.respondentView().question).toStrictEqual({
      code: 'q3',
      kind: 'text',
      text: 'Расскажи о себе',
      options: [],
      index: 3,
      total: 3,
      hasPrevious: true,
    });
  });

  it('вид следует за ответами: после принятого ответа — следующий вопрос', () => {
    const ar = restore('in_progress');
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    expect(ar.respondentView().question).toMatchObject({
      code: 'q2',
      index: 2,
      total: 2,
    });
  });

  it('тексты пула без ключа, если не заданы', () => {
    const view = restore('in_progress', {
      questionPool: { questions: simplePool().questions },
    }).respondentView();
    for (const key of ['inviteText', 'whyText']) {
      expect(view).not.toHaveProperty(key);
    }
    expect(view).not.toHaveProperty('completionText');
  });

  it('completionText в работе не показывается, даже если задан в пуле', () => {
    const view = restore('in_progress', {
      questionPool: simplePool({ completionText: 'Спасибо!' }),
    }).respondentView();
    expect(view).not.toHaveProperty('completionText');
  });
});

describe('respondentView — прогресс по маршруту, скачок при ветвлении', () => {
  const afterIntensity = (value: string) => {
    const ar = restore('in_progress', {
      questionPool: jumpPool(),
      currentQuestionCode: 'intensity',
      answers: [],
    });
    expect(ar.respondentView().question).toMatchObject({
      code: 'intensity',
      index: 7,
      total: 8,
    });
    expectOk(ar.answer(at(1), { questionCode: 'intensity', answer: value }));
    return ar.respondentView().question;
  };

  it('ветка base: «7 из 8» → «8 из 10»', () => {
    expect(afterIntensity('base')).toMatchObject({
      code: 'base_days',
      kind: 'multiple',
      index: 8,
      total: 10,
    });
  });

  it('ветка intensive: «7 из 8» → «8 из 9»', () => {
    expect(afterIntensity('intensive')).toMatchObject({
      code: 'intensive_time',
      kind: 'single',
      index: 8,
      total: 9,
    });
  });
});

describe('respondentView — invited, completed, abandoned', () => {
  it('invited: тексты приглашения, без вопроса', () => {
    const view = restore('invited').respondentView();
    expect(view).toStrictEqual({
      questionnaireId: QUESTIONNAIRE,
      kind: 'standard',
      status: 'invited',
      inviteText: 'Приглашаем пройти опрос',
      whyText: 'Это улучшит твои метрики',
    });
  });

  it('invited Лайкерта: kind likert, inviteText и whyText, вопроса нет', () => {
    const invited = expectOk(
      QuestionnaireAr.createLikert(
        likertInput({
          ...likertPool(),
          inviteText: 'Оцени коллегу',
          whyText: 'Это поможет ему расти',
        }),
        T0,
      ),
    );
    expect(invited.respondentView()).toStrictEqual({
      questionnaireId: QUESTIONNAIRE,
      kind: 'likert',
      status: 'invited',
      inviteText: 'Оцени коллегу',
      whyText: 'Это поможет ему расти',
    });
  });

  it('completed: completionText и тексты пула, вопроса нет', () => {
    const view = restore('completed', {
      completedAt: T0,
      questionPool: simplePool({ completionText: 'Спасибо! Анкета принята.' }),
    }).respondentView();
    expect(view).toStrictEqual({
      questionnaireId: QUESTIONNAIRE,
      kind: 'standard',
      status: 'completed',
      inviteText: 'Приглашаем пройти опрос',
      whyText: 'Это улучшит твои метрики',
      completionText: 'Спасибо! Анкета принята.',
    });
  });

  it('completed без completionText в пуле — ключа нет', () => {
    const view = restore('completed', { completedAt: T0 }).respondentView();
    expect(view).not.toHaveProperty('completionText');
    expect(view).not.toHaveProperty('question');
  });

  it('abandoned: статус, без вопроса и без completionText', () => {
    const view = restore('abandoned', {
      questionPool: simplePool({ completionText: 'Спасибо!' }),
    }).respondentView();
    expect(view).toMatchObject({
      questionnaireId: QUESTIONNAIRE,
      kind: 'standard',
      status: 'abandoned',
    });
    expect(view).not.toHaveProperty('question');
    expect(view).not.toHaveProperty('completionText');
  });
});

describe('respondentView — Лайкерт', () => {
  it('in_progress: kind likert, вопрос single, шкала 1–5 в options', () => {
    const ar = expectOk(QuestionnaireAr.createLikert(likertInput(), T0));
    expectOk(ar.start(at(1)));
    const view = ar.respondentView();
    expect(view).toMatchObject({
      questionnaireId: QUESTIONNAIRE,
      kind: 'likert',
      status: 'in_progress',
    });
    expect(view.question).toStrictEqual({
      code: 'm1',
      kind: 'single',
      text: 'Пишет код чисто',
      options: [
        { code: '1', label: 'Полностью не согласен' },
        { code: '2', label: 'Скорее не согласен' },
        { code: '3', label: 'Нейтрально / затрудняюсь ответить' },
        { code: '4', label: 'Скорее согласен' },
        { code: '5', label: 'Полностью согласен' },
      ],
      index: 1,
      total: 2,
    });
  });

  it('после ответа шкалой — второй вопрос с прогрессом 2 из 2', () => {
    const ar = expectOk(QuestionnaireAr.createLikert(likertInput(), T0));
    expectOk(ar.start(at(1)));
    expectOk(ar.answer(at(2), { questionCode: 'm1', answer: '4' }));
    expect(ar.respondentView().question).toMatchObject({
      code: 'm2',
      text: 'Думает алгоритмами',
      index: 2,
      total: 2,
    });
  });
});

describe('respondentView — ключей без значения нет', () => {
  it('первый вопрос без ответа: только code, kind, text, options, index, total', () => {
    const question = restore('in_progress').respondentView().question;
    expect(Object.keys(question ?? {}).sort()).toEqual([
      'code',
      'index',
      'kind',
      'options',
      'text',
      'total',
    ]);
  });
});

describe('respondentView — прежний ответ, уточнение, «Пред.»', () => {
  const answered = (
    current: string,
    answers: AnswerVo[],
    extra: Parameters<typeof stored>[1] = {},
  ) =>
    restore('in_progress', {
      questionPool: mixedPool(),
      currentQuestionCode: current,
      answers,
      ...extra,
    }).respondentView().question;

  it('множественный: answer.codes — коды выбора, text нет; hasPrevious', () => {
    const question = answered('q2', [
      { questionCode: 'q1', answerCode: 'yes', answeredAt: T0 },
      { questionCode: 'q2', answerCode: 'fe,be', answeredAt: T0 },
    ]);
    expect(question?.answer).toStrictEqual({ codes: ['fe', 'be'] });
    expect(question?.hasPrevious).toBe(true);
    expect(question).not.toHaveProperty('clarifying');
  });

  it('текстовый: answer.codes пуст, text — прежний ответ', () => {
    const question = answered('q3', [
      { questionCode: 'q1', answerCode: 'yes', answeredAt: T0 },
      { questionCode: 'q2', answerCode: 'fe', answeredAt: T0 },
      {
        questionCode: 'q3',
        answerCode: 'text',
        answerText: 'Про себя',
        answeredAt: T0,
      },
    ]);
    expect(question?.answer).toStrictEqual({ codes: [], text: 'Про себя' });
  });

  it('«Другое» с уточнением: codes и text; options[].withText только у варианта с withText', () => {
    const view = restore('in_progress', {
      questionPool: clarifyPool(),
      answers: [
        {
          questionCode: 'q1',
          answerCode: 'other',
          answerText: 'Своё',
          answeredAt: T0,
        },
      ],
    }).respondentView();
    expect(view.question?.answer).toStrictEqual({
      codes: ['other'],
      text: 'Своё',
    });
    expect(view.question?.options).toStrictEqual([
      { code: 'yes', label: 'Да' },
      { code: 'other', label: 'Другое', withText: true },
    ]);
  });

  it('на шаге уточнения: clarifying, answer.codes без text', () => {
    const question = restore('in_progress', {
      questionPool: clarifyPool(),
      answers: [{ questionCode: 'q1', answerCode: 'other', answeredAt: T0 }],
      awaitingClarification: true,
    }).respondentView().question;
    expect(question?.clarifying).toBe(true);
    expect(question?.answer).toStrictEqual({ codes: ['other'] });
  });

  it('вид с ответом, шагом и «Пред.» проходит RespondentViewSchema', () => {
    const view = restore('in_progress', {
      questionPool: clarifyPool(),
      currentQuestionCode: 'q2',
      answers: [
        { questionCode: 'q1', answerCode: 'yes', answeredAt: T0 },
        { questionCode: 'q2', answerCode: 'fe,other', answeredAt: T0 },
      ],
      awaitingClarification: true,
    }).respondentView();
    expect(v.safeParse(RespondentViewSchema, view).success).toBe(true);
  });
});

describe('respondentView — только чтение', () => {
  it('не меняет состояние, не публикует события, не сдвигает updatedAt', () => {
    const ar = restore('in_progress', { warnedAt: T0 + 1 });
    const before = ar.snapshot();
    ar.respondentView();
    ar.respondentView();
    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('respondentView — повреждённая запись', () => {
  it('in_progress без текущего вопроса — исключение, а не штатный отказ', () => {
    const ar = restore('in_progress', { currentQuestionCode: null });
    expect(() => ar.respondentView()).toThrow(
      'статус in_progress без текущего вопроса',
    );
  });

  it('текущий вопрос вне пула — исключение', () => {
    const ar = restore('in_progress', { currentQuestionCode: 'нет-такого' });
    expect(() => ar.respondentView()).toThrow('не найден в пуле');
  });

  it('текущий вопрос чужой ветки (нет в маршруте, прогресс undefined) — исключение', () => {
    const ar = restore('in_progress', {
      questionPool: jumpPool(),
      currentQuestionCode: 'base_days',
      answers: [
        { questionCode: 'intensity', answerCode: 'intensive', answeredAt: T0 },
      ],
    });
    const failure = (() => {
      try {
        ar.respondentView();
      } catch (error) {
        return error;
      }
    })();
    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).toContain('вне маршрута ответов');
  });
});
