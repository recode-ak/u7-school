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
// Кнопки приходят из кода (набор показа); вид подписывает цифрами строки
// выбора, собирает ряды `digits` и `nav` и убирает то, что человеку не нужно:
// автокнопку «Назад» (она увела бы с анкеты без прерывания) и «Ответить»
// (текст набирают сразу). Доступность действий — `questionnaire.scode.test.ts`;
// пример каждого состояния в пределах Telegram — снимки.

const QUESTIONNAIRE_ID = '00000000-0000-4000-8000-000000000042';

const TOPICS = [
  { code: 'fe', label: 'Фронтенд' },
  { code: 'be', label: 'Бэкенд' },
  { code: 'ops', label: 'DevOps' },
];

const OTHER = { code: 'other', label: 'Другое', withText: true };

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

const viewOf = (data: Record<string, unknown>) => ({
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
});

/** Вывод вида: `intro` — поле данных, как кладёт его код экрана. */
const render = (
  data: Record<string, unknown>,
  options: readonly ViewOption[] = [],
) => {
  const output = QuestionnaireView.render(
    viewOf(data) as never,
    kitOf(options) as never,
  );
  const message = output as unknown as {
    text: FormattedText;
    options: readonly ViewOption[];
  };
  return { text: PlainText.of(message.text), options: message.options };
};

/** Одинокий суррогат UTF-16: половинка эмодзи после обрезки по знакам. */
const LONE_SURROGATE =
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

const linesOf = (text: string): string[] =>
  text.split('\n').filter((line) => line.trim() !== '');

const question = (kind: string, extra: Record<string, unknown> = {}) => ({
  code: 'q1',
  kind,
  text: 'Что тебе интересно?',
  options: TOPICS,
  index: 1,
  total: 3,
  ...extra,
});

const inProgress = (
  asked: Record<string, unknown>,
  extra: Record<string, unknown> = {},
) => ({ kind: 'standard', status: 'in_progress', question: asked, ...extra });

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

describe('анкета — текст вопроса: «Другое» с уточнением', () => {
  const withOther = { options: [...TOPICS, OTHER] };

  test('множественный: у снятой отметки «Другое» уточнения не видно, хотя прежний ответ его хранит', () => {
    const { text } = render(
      inProgress(
        question('multiple', {
          ...withOther,
          answer: { codes: ['fe', 'other'], text: 'Rust' },
        }),
        { chosen: ['fe'] },
      ),
    );

    expect(linesOf(text)).toContain('4. [ ] Другое');
  });

  test('длинное уточнение режется с «…», а короткое остаётся целиком', () => {
    const long = 'я'.repeat(300);
    const { text } = render(
      inProgress(
        question('single', {
          ...withOther,
          answer: { codes: ['other'], text: long },
        }),
        { chosen: ['other'] },
      ),
    );

    const line = linesOf(text).find((one) =>
      one.startsWith('4. (•) Другое: «'),
    );
    expect(line).toBeDefined();
    expect(line).toContain('…');
    expect(line).not.toContain(long);
    expect((line ?? '').length).toBeLessThan(150);
  });

  test('шаг уточнения множественного: в приписке — вариант с withText среди выбранных', () => {
    const { text } = render(
      inProgress(
        question('multiple', {
          ...withOther,
          answer: { codes: ['fe', 'other'] },
          clarifying: true,
        }),
        { chosen: ['fe', 'other'] },
      ),
    );

    expect(
      linesOf(text).some((line) => line.startsWith('Ты выбрал «Другое».')),
    ).toBe(true);
  });
});

describe('анкета — текст вопроса: прежний текстовый ответ', () => {
  test('текстовый вопрос с прежним ответом — строка «Твой прежний ответ: «…»»', () => {
    const { text } = render(
      inProgress(
        question('text', {
          options: [],
          answer: { codes: [], text: 'Люблю JavaScript' },
        }),
      ),
    );

    expect(linesOf(text)).toContain('Твой прежний ответ: «Люблю JavaScript»');
  });

  test('длинный прежний ответ режется с «…»', () => {
    const long = 'ы'.repeat(500);
    const { text } = render(
      inProgress(
        question('text', { options: [], answer: { codes: [], text: long } }),
      ),
    );

    const line = linesOf(text).find((one) =>
      one.startsWith('Твой прежний ответ: «'),
    );
    expect(line).toBeDefined();
    expect(line).toContain('…');
    expect(line).not.toContain(long);
    expect((line ?? '').length).toBeLessThan(260);
  });

  test.each([
    ['уточнение (предел 80), эмодзи со смещения 78', 78],
    ['прежний текстовый ответ (предел 200), эмодзи со смещения 198', 198],
  ])(
    'обрезка %s: эмодзи на границе не оставляет одинокого суррогата',
    (name, at) => {
      const long = `${'я'.repeat(at)}😀😀😀 хвост`;
      const data = name.startsWith('уточнение')
        ? inProgress(
            question('single', {
              options: [...TOPICS, OTHER],
              answer: { codes: ['other'], text: long },
            }),
            { chosen: ['other'] },
          )
        : inProgress(
            question('text', {
              options: [],
              answer: { codes: [], text: long },
            }),
          );

      const { text } = render(data);

      expect(text).toContain('…');
      expect(text).not.toMatch(LONE_SURROGATE);
    },
  );
});

describe('анкета — кнопки беседы', () => {
  const back: ViewOption = { kind: 'back', label: 'Назад' };
  const action = (name: string, label: string): ViewOption => ({
    kind: 'action',
    name,
    label,
  });
  const rows = (name: string, options = TOPICS): ViewOption[] =>
    options.map((option) => ({
      kind: 'row',
      name,
      value: option.code,
      label: option.label,
    }));
  const PREV = action('prev', '◀️ Пред.');
  const NEXT = action('next', 'След. ▶️');
  const KEEP = action('keep', 'След. ▶️');
  const SKIP = action('skip', '⏭️ Пропустить');
  const ABANDON = action('abandon', '⏹ Прервать анкету');

  /** Кнопка цифры: подпись и ключ ряда `digits`. */
  const digit = (name: string, value: string, label: string): ViewOption => ({
    kind: 'row',
    name,
    value,
    label,
    row: 'digits',
  });
  const nav = (option: ViewOption): ViewOption => ({ ...option, row: 'nav' });

  test('одиночный: подписи — номера вариантов, один ряд «digits»; «Прервать» отдельно, без ключа ряда', () => {
    const { options } = render(inProgress(question('single')), [
      ...rows('pick'),
      ABANDON,
      back,
    ]);

    expect(options).toEqual([
      digit('pick', 'fe', '1'),
      digit('pick', 'be', '2'),
      digit('pick', 'ops', '3'),
      ABANDON,
    ]);
    expect(options.at(-1)?.row).toBeUndefined();
  });

  test('множественный: у отмеченных «✓»; «Пред.» и «След.» — один ряд «nav», «Прервать» отдельно', () => {
    const { options } = render(
      inProgress(question('multiple'), { chosen: ['fe', 'ops'] }),
      [...rows('mark'), PREV, NEXT, ABANDON, back],
    );

    expect(options).toEqual([
      digit('mark', 'fe', '1✓'),
      digit('mark', 'be', '2'),
      digit('mark', 'ops', '3✓'),
      nav(PREV),
      nav(NEXT),
      ABANDON,
    ]);
  });

  test('«Пред.» и «След.» (оставить, keep: прежний ответ) — один ряд «nav»', () => {
    const { options } = render(
      inProgress(question('single', { answer: { codes: ['fe'] } }), {
        chosen: ['fe'],
      }),
      [...rows('pick'), PREV, KEEP, ABANDON],
    );

    expect(options.slice(3)).toEqual([nav(PREV), nav(KEEP), ABANDON]);
  });

  test('шаг уточнения: «Пред.» и «Пропустить» — один ряд «nav»; «Ответить» не кнопка', () => {
    const { options } = render(
      inProgress(
        question('single', {
          options: [...TOPICS, OTHER],
          answer: { codes: ['other'] },
          clarifying: true,
        }),
        { chosen: ['other'] },
      ),
      [action('write', '✍️ Ответить'), PREV, SKIP, ABANDON, back],
    );

    expect(options).toEqual([nav(PREV), nav(SKIP), ABANDON]);
  });

  test('следа в истории нет: сообщение правится на месте', () => {
    expect(
      QuestionnaireView.history(
        viewOf(inProgress(question('single'))) as never,
      ),
    ).toBeUndefined();
  });
});
