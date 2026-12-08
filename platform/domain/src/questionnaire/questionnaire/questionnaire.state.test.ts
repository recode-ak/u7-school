import { describe, expect, it } from 'bun:test';
import { SensitiveMask } from 'dmg-core';
import * as v from 'valibot';
import { QuestionnaireArDef } from './questionnaire.ar';
import { likertPool, simplePool } from './questionnaire.fixture';
import { AnswerVo, type QuestionnaireState } from './questionnaire.state';

// Контракт state по Def (DOM-11/12): числовая запись, обе ветки `kind` (variant),
// старая запись с `draftAnswers` и `cancelWarning` в пуле читается, лишние ключи
// в разобранном состоянии отброшены.
// Фолбэки `updatedAt`/`version` — `BaseEntityFields` фреймворка (TST-09), на записи
// через репозиторий — `questionnaire.json-repo.test.ts`.

const T = Date.UTC(2026, 5, 1, 10);
const legacyStandard = {
  kind: 'standard',
  uuid: '00000000-0000-4000-8000-000000000042',
  respondentId: '00000000-0000-4000-8000-000000000007',
  status: 'in_progress',
  currentQuestionCode: 'q1',
  draftAnswers: {},
  answers: [
    {
      questionCode: 'q0',
      answerCode: 'a',
      answeredAt: T + 30 * 60_000,
    },
  ],
  questionPool: simplePool(),
  ownerInfo: { courseId: 'c' },
  createdAt: T,
  completedAt: null,
};
const legacyLikert = {
  ...legacyStandard,
  kind: 'likert',
  currentQuestionCode: 'm1',
  answers: [],
  questionPool: likertPool(),
};

const parse = (value: unknown) => v.safeParse(QuestionnaireArDef.state, value);

type Row = {
  title: string;
  value: unknown;
  valid?: boolean;
  output?: (out: QuestionnaireState) => void;
};

describe('QuestionnaireState — числовая запись и ветки kind', () => {
  it.each<Row>([
    {
      title: 'принимает числовую запись: даты и version как есть',
      value: { ...legacyStandard, createdAt: T, updatedAt: T + 5, version: 7 },
      valid: true,
      output: (out) => expect([out.updatedAt, out.version]).toEqual([T + 5, 7]),
    },
    {
      title: 'запись с шагом уточнения: флаг сохраняется',
      value: { ...legacyStandard, awaitingClarification: true },
      valid: true,
      output: (out) => expect(out.awaitingClarification).toBe(true),
    },
    {
      title: 'отклоняет likert-вопросы у standard',
      value: { ...legacyStandard, questionPool: likertPool() },
    },
    {
      title: 'отклоняет standard-вопросы у likert',
      value: { ...legacyLikert, questionPool: simplePool() },
    },
  ])('$title', ({ value, valid = false, output }) => {
    const res = parse(value);
    expect(res.success).toBe(valid);
    if (res.success) output?.(res.output);
  });
});

describe('QuestionnaireState — старая запись с черновиком и предупреждением', () => {
  const OLD_WARNING =
    'Анкета прервана. Ты можешь начать заново в карточке курса.';

  it.each([
    [
      'standard',
      {
        ...legacyStandard,
        draftAnswers: { q2: 'fe,be' },
        questionPool: { ...simplePool(), cancelWarning: OLD_WARNING },
      },
    ],
    [
      'likert',
      {
        ...legacyLikert,
        draftAnswers: { m1: '3' },
        questionPool: { ...likertPool(), cancelWarning: OLD_WARNING },
      },
    ],
  ] as const)(
    '%s: запись читается, ключей черновика и предупреждения в состоянии нет',
    (kind, row) => {
      const res = parse(row);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.output.kind).toBe(kind);
        expect(Object.keys(res.output)).not.toContain('draftAnswers');
        expect(Object.keys(res.output.questionPool)).not.toContain(
          'cancelWarning',
        );
        expect(res.output.answers).toEqual(row.answers);
      }
    },
  );
});

describe('QuestionnaireState — ответ с флагом sensitive', () => {
  const closedAnswer = {
    questionCode: 'q0',
    answerCode: 'a',
    answerText: 'личное',
    answeredAt: T,
    sensitive: true,
  };

  it('ответ без ключа sensitive (legacyStandard) читается, ключ в выходе не появляется', () => {
    const res = parse(legacyStandard);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.output.answers).toEqual(legacyStandard.answers);
      expect(res.output.answers[0]).not.toHaveProperty('sensitive');
    }
  });

  it('маска не меняет ответ без ключа sensitive', () => {
    const res = parse(legacyStandard);
    if (!res.success) throw new Error('запись не разобрана');
    expect(new SensitiveMask().apply(AnswerVo, res.output.answers[0])).toEqual(
      legacyStandard.answers[0],
    );
  });

  it('ответ с sensitive: true читается, флаг и значения сохранены', () => {
    const res = parse({ ...legacyStandard, answers: [closedAnswer] });
    expect(res.success).toBe(true);
    if (res.success) expect(res.output.answers).toEqual([closedAnswer]);
  });

  it('ответ с sensitive: false читается', () => {
    const answer = { ...closedAnswer, sensitive: false };
    expect(parse({ ...legacyStandard, answers: [answer] }).success).toBe(true);
  });

  it.each(['x', '1', null])('sensitive: %p — запись отвергается', (bad) => {
    const answer = { ...closedAnswer, sensitive: bad };
    expect(parse({ ...legacyStandard, answers: [answer] }).success).toBe(false);
  });
});
