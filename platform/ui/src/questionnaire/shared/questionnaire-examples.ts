/** Идентификаторы и тексты примеров экрана и уведомлений анкеты (вымышленные). */
export const QUESTIONNAIRE_EXAMPLE_ID = '00000000-0000-4000-8000-0000000e0001';
export const COURSE_EXAMPLE_ID = '00000000-0000-4000-8000-0000000e0002';

/** Название курса в примерах. */
export const COURSE_EXAMPLE_TITLE = 'JavaScript с нуля';

/** Варианты одиночного вопроса. */
export const EXPERIENCE_OPTIONS = [
  { code: 'novice', label: 'Новичок' },
  { code: 'mid', label: 'Средний' },
  { code: 'pro', label: 'Опытный' },
];

/** Варианты множественного вопроса. */
export const TOPIC_OPTIONS = [
  { code: 'fe', label: 'Фронтенд' },
  { code: 'be', label: 'Бэкенд' },
  { code: 'ops', label: 'DevOps' },
];

/** Шкала Лайкерта от 1 до 5 — подписи как в домене. */
export const SCALE_OPTIONS = [
  { code: '1', label: 'Полностью не согласен' },
  { code: '2', label: 'Скорее не согласен' },
  { code: '3', label: 'Нейтрально / затрудняюсь ответить' },
  { code: '4', label: 'Скорее согласен' },
  { code: '5', label: 'Полностью согласен' },
];

/** Восемь длинных вариантов: подпись у самого лимита кнопки Telegram (64 знака). */
export const LONG_OPTIONS = Array.from({ length: 8 }, (_, index) => ({
  code: `v${index + 1}`,
  label: `Вариант ${index + 1}: довольно длинный вариант ответа для проверки`,
}));

/** Длинный текст вопроса. */
export const LONG_QUESTION_TEXT =
  'Расскажи подробно, какие темы тебе больше всего интересны в программировании и почему именно они, какой у тебя опыт работы с ними и чему ты хотел бы научиться за время обучения на курсе, если выбирать из всего, что мы предлагаем';

/** Сборщики примеров экрана «Анкета»: адрес, вопрос, строки отметок. */
export class QuestionnaireExamples {
  private constructor() {}

  /** Параметры адреса примера. */
  static params(extra: { intro?: boolean; picked?: string[] } = {}) {
    return { questionnaireId: QUESTIONNAIRE_EXAMPLE_ID, ...extra };
  }

  /** Текущий вопрос примера: позиция `index` из `total`. */
  static question(
    kind: 'single' | 'multiple' | 'text',
    text: string,
    options: { code: string; label: string }[],
    position: { index: number; total: number } = { index: 1, total: 3 },
  ) {
    return { code: 'q1', kind, text, options, ...position };
  }

  /** Строки отметок примера: у отмеченных метка «✅ ». */
  static marks(picked: readonly string[]) {
    return TOPIC_OPTIONS.map((option) => ({
      code: option.code,
      label: picked.includes(option.code) ? `✅ ${option.label}` : option.label,
    }));
  }
}
