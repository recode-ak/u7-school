import { StreamStatusMarks } from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { ProfileMentoringScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { StudyOutcomeText } from '../shared/study-outcome-text';

type Data = DataOf<typeof ProfileMentoringScreenDef>;
type Row = Data['streams']['rows'][number];
type Bucket = Data['outcomes'][number];

/** Слова окна «Менторство»: строка без данных не показывается. */
class MentoringWindowText {
  constructor(
    private readonly text: TextBuilder,
    private readonly zone: LocalZone,
  ) {}

  /** Потоков всего, разбивка по статусам и период. */
  totals(data: Data): void {
    this.text.paragraph().bold('Вёл потоков:').text(` ${data.total}`);
    for (const { status, count } of data.byStatus) {
      this.text.line().text(`${StreamStatusMarks.label(status)} — ${count}`);
    }
    if (data.since !== undefined) {
      const until =
        data.until === undefined
          ? ''
          : ` до ${this.zone.formatDate(data.until)}`;
      this.text
        .line()
        .bold('📅 Период:')
        .text(` с ${this.zone.formatDate(data.since)}${until}`);
    }
  }

  /** Студентов всего и исходы строкой на корзину. */
  students(data: Data): void {
    if (data.people !== undefined) {
      this.text.paragraph().bold('Студентов всего:').text(` ${data.people}`);
    }
    for (const bucket of data.outcomes) {
      this.text.line().text(MentoringWindowText.bucket(bucket));
    }
  }

  /** Поток: название и статус, ниже даты, студенты и корзины исходов. */
  stream(row: Row): void {
    const ended =
      row.completedAt === undefined
        ? ''
        : ` до ${this.zone.formatDate(row.completedAt)}`;
    this.text
      .line()
      .text(`• «${row.title}» — ${StreamStatusMarks.label(row.status)}`);
    this.text
      .line()
      .text(
        `  с ${this.zone.formatDate(row.startDate)}${ended} · студентов: ${row.students}`,
      );
    if (row.outcomes.length > 0) {
      this.text
        .line()
        .text(`  ${row.outcomes.map(MentoringWindowText.bucket).join(', ')}`);
    }
  }

  private static bucket(bucket: Bucket): string {
    return `${StudyOutcomeText.of(bucket)} — ${bucket.count}`;
  }
}

/**
 * Окно «Менторство» в беседе: сколько потоков вёл человек, период, студенты и
 * их исходы словами, потоки и число отзывов как ментору. Только факты, без
 * мест и сравнений; строка без данных скрыта. Возврат —
 * автокнопка «Назад» беседы.
 *
 * @see ./profile-mentoring.view.test.ts
 */
export const ProfileMentoringView = ScreenPresenter.of(
  ProfileMentoringScreenDef,
  {
    render: ({ data, context }, kit) => {
      if (data === undefined) {
        return kit.message(ProfileMentoringScreenDef.label);
      }

      const text = new TextBuilder().bold(ProfileMentoringScreenDef.label);
      if (data.total === 0) {
        text.paragraph().text('Потоков пока нет.');
        return kit.message(text.build(), kit.options);
      }

      const words = new MentoringWindowText(
        text,
        LocalZone.of(context.timeZone),
      );
      words.totals(data);
      words.students(data);
      text.paragraph().bold('📚 Потоки:');
      for (const row of data.streams.rows) words.stream(row);
      if (data.streams.more > 0) {
        text.line().text(`… и ещё ${data.streams.more}`);
      }
      if (data.reviewsAsMentor !== undefined) {
        text
          .paragraph()
          .bold('Отзывов как ментору:')
          .text(` ${data.reviewsAsMentor}`);
      }
      return kit.message(text.build(), kit.options);
    },
  },
);
