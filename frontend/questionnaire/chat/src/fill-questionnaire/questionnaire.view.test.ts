import { describe, expect, test } from 'bun:test';
import {
  type FormattedText,
  PlainText,
  TextBuilder,
  type ViewOption,
} from 'dmg-ui/chat-ui';
import { MemoryMessenger } from 'dmg-ui/chat-ui/testing';
import { QuestionnaireView } from './questionnaire.view';

// Текст и кнопки экрана «Анкета» в беседе: состояние (приглашение, вопрос,
// итог, закрыта) выбирают данные и параметр `intro`, текст — по строкам.
// Кнопки приходят из кода (набор показа), вид их не придумывает: он прячет
// «Ответить» (текст набирают сразу) и ничего не дублирует. Доступность
// действий — `questionnaire.scode.test.ts`; пример каждого состояния в
// пределах Telegram — снимки.

const QUESTIONNAIRE_ID = '00000000-0000-4000-8000-000000000042';

const OPTIONS = [
  { code: 'fe', label: 'Фронтенд' },
  { code: 'be', label: 'Бэкенд' },
];

/** Набор показа с возможностями подставного мессенджера (с правкой на месте) и сообщением как у `ViewKit`. */
const kitOf = (options: readonly ViewOption[]) => ({
  capabilities: MemoryMessenger.editing().capabilities,
  options,
  message: (
    text: string | FormattedText,
    shown: readonly ViewOption[] = options,
  ) => ({
    kind: 'text',
    text: typeof text === 'string' ? TextBuilder.of(text) : text,
    options: shown,
  }),
});

/** Вывод вида: `intro` — поле данных, как кладёт его код экрана. */
const render = (
  data: Record<string, unknown>,
  options: readonly ViewOption[] = [],
) => {
  const view = {
    status: 'ready',
    revision: 1,
    address: {
      screen: 'questionnaire/questionnaire',
      params: { questionnaireId: QUESTIONNAIRE_ID },
    },
    data: {
      questionnaireId: QUESTIONNAIRE_ID,
      ...data,
    },
    context: { timeZone: 'Asia/Oral' },
    actions: [],
    locals: [],
  };
  const output = QuestionnaireView.render(
    view as never,
    kitOf(options) as never,
  );
  const message = output as unknown as {
    text: FormattedText;
    options: readonly ViewOption[];
  };
  return { text: PlainText.of(message.text), options: message.options };
};

const linesOf = (text: string): string[] =>
  text.split('\n').filter((line) => line.trim() !== '');

const question = (kind: string, extra: Record<string, unknown> = {}) => ({
  code: 'q1',
  kind,
  text: 'Какой у тебя опыт?',
  options: OPTIONS,
  index: 1,
  total: 3,
  ...extra,
});

describe('анкета — текст беседы: запасные фразы', () => {
  test('приглашение без текста — запасная фраза', () => {
    const { text } = render({
      kind: 'standard',
      status: 'in_progress',
      intro: true,
      question: question('single'),
    });

    expect(linesOf(text)).toEqual([
      '📋 Анкета',
      'Ответь на несколько вопросов.',
    ]);
  });

  test('итог без текста завершения — одна строка', () => {
    const { text } = render({ kind: 'standard', status: 'completed' });

    expect(linesOf(text)).toEqual(['✅ Анкета завершена']);
  });
});

describe('анкета — кнопки беседы', () => {
  const back: ViewOption = { kind: 'back', label: 'Назад' };
  const action = (name: string, label: string): ViewOption => ({
    kind: 'action',
    name,
    label,
  });

  test('текстовый вопрос: «Ответить» не кнопка (текст набирают сразу), остальное на месте и «Назад» одна', () => {
    const { options } = render(
      {
        kind: 'standard',
        status: 'in_progress',
        question: question('text', { options: [] }),
      },
      [
        action('write', '✍️ Ответить'),
        action('abandon', '⏹ Прервать анкету'),
        back,
      ],
    );

    expect(options).toEqual([action('abandon', '⏹ Прервать анкету'), back]);
  });

  test('множественный вопрос: строки отметок, «След.», «Прервать», «Назад» — в порядке набора, без дублей', () => {
    const rows: ViewOption[] = OPTIONS.map((option) => ({
      kind: 'row',
      name: 'mark',
      value: option.code,
      label: option.label,
    }));
    const input = [
      ...rows,
      action('next', 'След. ▶️'),
      action('abandon', '⏹ Прервать анкету'),
      back,
    ];

    const { options } = render(
      {
        kind: 'standard',
        status: 'in_progress',
        question: question('multiple'),
      },
      input,
    );

    expect(options).toEqual(input);
  });
});
