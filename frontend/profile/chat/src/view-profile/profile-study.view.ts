import { StudyDuration } from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { ProfileStudyScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { StudyOutcomeText } from '../shared/study-outcome-text';

type Data = DataOf<typeof ProfileStudyScreenDef>;
type Row = Data['rows'][number];

/** Слова окна «Учёба»: строка без данных не показывается. */
class StudyWindowText {
  constructor(
    private readonly text: TextBuilder,
    private readonly zone: LocalZone,
  ) {}

  /** Поток: исход и, строкой ниже, даты, шаги и время на шагах. */
  row(row: Row): void {
    const title =
      row.title === undefined ? 'поток не найден' : `«${row.title}»`;
    this.text.line().text(`• ${title} — ${StudyOutcomeText.of(row)}`);
    const dates =
      row.endedAt === undefined
        ? `с ${this.zone.formatDate(row.enrolledAt)}`
        : `с ${this.zone.formatDate(row.enrolledAt)} до ${this.zone.formatDate(row.endedAt)}`;
    const details = [
      dates,
      ...(row.steps === undefined
        ? []
        : [`шагов: ${row.steps.completed} из ${row.steps.total}`]),
      ...(row.studyMs === undefined
        ? []
        : [`время на шагах: ${StudyDuration.of(row.studyMs)}`]),
    ];
    this.text.line().text(`  ${details.join(' · ')}`);
  }

  /** Итоги: с какого времени учится, последнее занятие, дни и ритм. */
  totals(data: Data): void {
    const lines: [string, string][] = [];
    if (data.since !== undefined) {
      lines.push(['📅 В учёбе с:', this.zone.formatDate(data.since)]);
    }
    if (data.lastStudyAt !== undefined) {
      lines.push([
        '🕐 Последнее занятие:',
        this.zone.formatDate(data.lastStudyAt),
      ]);
    }
    if (data.studyDays !== undefined) {
      lines.push(['📆 Дней занятий:', String(data.studyDays)]);
    }
    if (data.rhythm !== undefined) {
      const { activeWeeks, periodWeeks, longestStreak } = data.rhythm;
      lines.push([
        '🗓 Недель с занятиями:',
        `${activeWeeks} из ${periodWeeks} · самая долгая серия: ${longestStreak}`,
      ]);
    }
    lines.forEach(([label, value], at) => {
      if (at === 0) this.text.paragraph();
      else this.text.line();
      this.text.bold(label).text(` ${value}`);
    });
  }
}

/**
 * Окно «Учёба» в беседе: потоки с исходом словами, датами по зоне места
 * беседы, шагами и временем, затем итоги и ритм. Только факты; строка без
 * данных скрыта. Возврат — автокнопка «Назад» беседы.
 *
 * @see ./profile-study.view.test.ts
 */
export const ProfileStudyView = ScreenPresenter.of(ProfileStudyScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(ProfileStudyScreenDef.label);

    const text = new TextBuilder().bold(ProfileStudyScreenDef.label);
    if (data.rows.length === 0) {
      text.paragraph().text('Участий в потоках пока нет.');
      return kit.message(text.build(), kit.options);
    }

    const words = new StudyWindowText(text, LocalZone.of(context.timeZone));
    text.paragraph().bold('📚 Потоки:');
    for (const row of data.rows) words.row(row);
    if (data.more > 0) text.line().text(`… и ещё ${data.more}`);
    words.totals(data);
    return kit.message(text.build(), kit.options);
  },
});
