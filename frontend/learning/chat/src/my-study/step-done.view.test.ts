import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StepDoneView } from './step-done.view';

// Итог завершения шага в беседе: что закончилось (урок, проект, программа) и
// прогресс по модулю. Блок итога занятия «⏱ Занятие закрыто: …» — только
// у программы и только когда код экрана прислал `done.closed` (занятие закрыл
// конец программы); подписи кнопок и прочие тексты закреплены снимками примеров
// беседы (`open-school-bot.preview.test.ts`).

const STUDENT = '00000000-0000-4000-8000-0000000e0001';

/** Непустые строки текста по данным экрана: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown>): string[] => {
  const output = StepDoneView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

const program = (extra: Record<string, unknown> = {}) => ({
  done: {
    level: 'program',
    module: { completed: 5, total: 5 },
    studentId: STUDENT,
    sessionOpen: false,
    ...extra,
  },
});

describe('шаг завершён — итог занятия при конце программы', () => {
  test('занятие закрыл конец программы: «⏱ Занятие закрыто: 1 ч 25 мин, пройдено шагов: 4» — после итога программы', () => {
    const lines = linesOf(
      program({ closed: { durationMinutes: 85, steps: 4 } }),
    );

    expect(lines).toContain('⏱ Занятие закрыто: 1 ч 25 мин, пройдено шагов: 4');
    expect(lines).toContain('🏆 Программа модуля пройдена!');
    expect(
      lines.indexOf('⏱ Занятие закрыто: 1 ч 25 мин, пройдено шагов: 4'),
    ).toBeGreaterThan(lines.indexOf('🏆 Программа модуля пройдена!'));
  });

  test('блока closed нет: строки про занятие нет, текст итога программы прежний', () => {
    const lines = linesOf(program());

    expect(lines.join('\n')).not.toContain('Занятие закрыто');
    expect(lines).toContain('🏆 Программа модуля пройдена!');
    expect(lines).toContain('Итог поставит ментор.');
  });

  test('урок и проект: строки про занятие нет', () => {
    for (const level of ['lesson', 'project']) {
      const lines = linesOf({
        done: {
          level,
          title: 'Переменные',
          module: { completed: 3, total: 5 },
          studentId: STUDENT,
          sessionOpen: true,
        },
      });

      expect(lines.join('\n')).not.toContain('Занятие закрыто');
    }
  });
});

describe('итог шага — след в истории (D-UI-52)', () => {
  test('ключ следа есть: итог остаётся в беседе, следующий урок приходит новым сообщением', () => {
    expect(
      StepDoneView.history({ address: { lessonId: 'l' } } as never),
    ).toBeDefined();
  });
});
