import { CountedNoun } from '@u7-scl/fe-app';
import type { ParticipationVo } from '@u7-scl/ui';

/**
 * Сводка участия на карточке человека — вместо «достижений»: строка на
 * каждое участие, которое есть, в порядке «студент, ментор, автор», числа со
 * склонением; у автора нулевая часть (курсы или модули) не называется.
 *
 * @see ./participation-text.test.ts
 */
export class ParticipationText {
  private static readonly STREAMS = CountedNoun.of([
    'поток',
    'потока',
    'потоков',
  ]);
  private static readonly COURSES = CountedNoun.of(['курс', 'курса', 'курсов']);

  private constructor() {}

  /** Строки сводки; участия нет — пусто. */
  static lines(participation: ParticipationVo): string[] {
    const { student, mentor, author } = participation;
    const lines: string[] = [];
    if (student !== undefined) {
      lines.push(`🎓 Студент — ${ParticipationText.STREAMS.text(student)}`);
    }
    if (mentor !== undefined) {
      lines.push(`🧭 Ментор — ${ParticipationText.STREAMS.text(mentor)}`);
    }
    if (author !== undefined) {
      const works = [
        ...(author.courses > 0
          ? [ParticipationText.COURSES.text(author.courses)]
          : []),
        ...(author.modules > 0
          ? [CountedNoun.MODULES.text(author.modules)]
          : []),
      ];
      lines.push(`✍️ Автор — ${works.join(', ')}`);
    }
    return lines;
  }
}
