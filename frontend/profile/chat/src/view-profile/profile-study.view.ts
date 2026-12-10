import { StudyDuration } from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { ProfileStudyScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, type TextBuilder } from 'dmg-ui/chat-ui';
import { StudyOutcomeText } from '../shared/study-outcome-text';
import { WindowCard } from '../shared/window-card';

type Data = DataOf<typeof ProfileStudyScreenDef>;
type Row = NonNullable<Data['row']>;

/** Слова карточки «Студенчество»: строка без данных не показывается. */
class StudyCardText {
  constructor(
    private readonly text: TextBuilder,
    private readonly zone: LocalZone,
  ) {}

  /** Поток: название, исход, даты участия, шаги и время на шагах. */
  row(row: Row): void {
    const title =
      row.title === undefined ? 'Поток не найден' : `«${row.title}»`;
    const ended =
      row.endedAt === undefined
        ? ''
        : ` до ${this.zone.formatDate(row.endedAt)}`;
    this.text.paragraph().bold(`📚 ${title}`);
    this.labelled('Статус:', StudyOutcomeText.of(row));
    this.labelled(
      '⏳ Участие:',
      `с ${this.zone.formatDate(row.enrolledAt)}${ended}`,
    );
    if (row.steps !== undefined) {
      const { completed, total } = row.steps;
      this.labelled('👣 Шагов пройдено:', `${completed} из ${total}`);
    }
    if (row.studyMs !== undefined) {
      this.labelled('⏱ Время на шагах:', StudyDuration.of(row.studyMs));
    }
  }

  /** Итоги учёбы: с какого времени, последнее занятие, дни и ритм. */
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

  private labelled(label: string, value: string): void {
    this.text.line().bold(label).text(` ${value}`);
  }
}

/**
 * Окно «Студенчество» в беседе — карточка участия в потоке: название, исход
 * словами, даты по зоне места беседы, шаги и время; на первой карточке —
 * итоги учёбы. Только факты; строка без данных скрыта. Листание и кнопки
 * других окон — `WindowCard`; возврат — автокнопка «Назад» беседы.
 *
 * @see ../shared/window-card.test.ts
 */
export const ProfileStudyView = ScreenPresenter.of(ProfileStudyScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(ProfileStudyScreenDef.label);

    const label = ProfileStudyScreenDef.label;
    const text = WindowCard.head(label, 'Поток', data.index, data.total);
    if (data.row === undefined) {
      text.paragraph().text('Участий в потоках пока нет.');
      return kit.message(text.build(), WindowCard.rows(kit.options));
    }

    const words = new StudyCardText(text, LocalZone.of(context.timeZone));
    words.row(data.row);
    words.totals(data);
    return kit.message(text.build(), WindowCard.rows(kit.options));
  },
});
