import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import { QuestionnaireAr } from './questionnaire.ar';
import {
  jumpPool,
  likertInput,
  likertPool,
  mixedPool,
  QUESTIONNAIRE,
  simplePool,
  stored,
  T0,
} from './questionnaire.fixture';

// Контракт `respondentView()` (Ф2, решения 1–2 брифа): плоский ответ «под сценарий»
// для экрана респондента. `view()` базы — состояние — не трогается. В виде нет
// `answers`, `ownerInfo`, `draftAnswers`, `currentQuestionCode`; необязательные тексты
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
const FORBIDDEN = [
  'answers',
  'ownerInfo',
  'draftAnswers',
  'currentQuestionCode',
] as const;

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

  it('множественный выбор: kind multiple, прогресс по маршруту, cancelWarning из пула', () => {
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
      cancelWarning: 'Прогресс будет потерян',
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
    for (const key of ['inviteText', 'whyText', 'cancelWarning']) {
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

describe('respondentView — прогресс по маршруту, скачок M (критерий 5)', () => {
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
    const view = restore('invited', {
      questionPool: simplePool({ cancelWarning: 'Прогресс будет потерян' }),
    }).respondentView();
    expect(view).toStrictEqual({
      questionnaireId: QUESTIONNAIRE,
      kind: 'standard',
      status: 'invited',
      inviteText: 'Приглашаем пройти опрос',
      whyText: 'Это улучшит твои метрики',
      cancelWarning: 'Прогресс будет потерян',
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

describe('respondentView — что в виде не показывается', () => {
  it.each(['invited', 'in_progress', 'completed', 'abandoned'] as const)(
    '%s: нет answers, ownerInfo, draftAnswers, currentQuestionCode',
    (status) => {
      const view = restore(status, {
        answers: [{ questionCode: 'q0', answerCode: 'yes', answeredAt: T0 }],
        draftAnswers: { q2: 'fe' },
      }).respondentView();
      for (const key of FORBIDDEN) expect(view).not.toHaveProperty(key);
    },
  );

  it('вопрос содержит только code, kind, text, options, index, total', () => {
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

  it('запись standard с непустым draftAnswers: вид совпадает с видом без черновика', () => {
    const build = (draftAnswers: Record<string, string>) =>
      restore('in_progress', {
        questionPool: mixedPool(),
        currentQuestionCode: 'q2',
        answers: [{ questionCode: 'q1', answerCode: 'yes', answeredAt: T0 }],
        draftAnswers,
      }).respondentView();
    expect(build({ q2: 'fe,be' })).toStrictEqual(build({}));
  });

  it('запись likert с непустым draftAnswers: вид совпадает с видом без черновика', () => {
    const base = expectOk(
      QuestionnaireAr.createLikert(likertInput(), T0),
    ).snapshot();
    const build = (draftAnswers: Record<string, string>) =>
      QuestionnaireAr.restore({
        ...base,
        status: 'in_progress',
        currentQuestionCode: 'm1',
        draftAnswers,
      }).respondentView();
    expect(build({ m1: '3' })).toStrictEqual(build({}));
    expect(build({ m1: '3' }).question?.code).toBe('m1');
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

  it('view() базы остаётся состоянием: ответ с answers, не видом респондента', () => {
    const ar = restore('in_progress');
    expect(ar.view()).toMatchObject({
      uuid: QUESTIONNAIRE,
      answers: [],
      currentQuestionCode: 'q1',
    });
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
    // Дефект записи — исключение домена, а не TypeError от отсутствующего метода.
    expect(failure).toBeInstanceOf(Error);
    expect(failure).not.toBeInstanceOf(TypeError);
  });
});
