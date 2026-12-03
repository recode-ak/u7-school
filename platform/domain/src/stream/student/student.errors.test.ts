import { describe, expect, it } from 'bun:test';
import { StudentErrors } from './student.errors';

describe('StudentErrors — тексты, видимые пользователю', () => {
  it('тексты переходов и выбора «что дальше» не содержат сырого статуса (Т10)', () => {
    for (const code of [
      'NOT_STUDYING',
      'NOT_COMPLETABLE',
      'NOT_ENROLLED',
      'NOT_COMPLETED',
      'NEXT_NOT_ALLOWED',
    ] as const) {
      expect(StudentErrors[code].label).not.toMatch(
        /'(enrolled|active|abandoned|advanced|not_advanced)'/,
      );
    }
  });

  // Второй текст — причина отключения кнопки «Хочу учиться дальше» на экране
  // «Что дальше?»: экран берёт её из ошибки, а не пишет второй раз.
  it.each([
    [
      'NOT_COMPLETED',
      'conflict',
      'Выбор «что дальше» — только после завершения потока',
    ],
    [
      'NEXT_NOT_ALLOWED',
      'conflict',
      '«Дальше» доступно после пройденного модуля.',
    ],
  ] as const)('%s — kind %s, текст «%s»', (code, kind, label) => {
    expect(StudentErrors[code]).toMatchObject({ kind, label });
  });
});
