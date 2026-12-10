import { StreamStatusMarks } from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { ProfileMentoringScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, type TextBuilder } from 'dmg-ui/chat-ui';
import { StudyOutcomeText } from '../shared/study-outcome-text';
import { WindowCard } from '../shared/window-card';

type Data = DataOf<typeof ProfileMentoringScreenDef>;
type Row = NonNullable<Data['row']>;
type Bucket = Data['outcomes'][number];

/** Слова карточки «Менторство»: строка без данных не показывается. */
class MentoringCardText {
  constructor(
    private readonly text: TextBuilder,
    private readonly zone: LocalZone,
  ) {}

  /** Поток: название, статус, период, студенты и их исходы. */
  row(row: Row): void {
    const ended =
      row.completedAt === undefined
        ? ''
        : ` до ${this.zone.formatDate(row.completedAt)}`;
    this.text.paragraph().bold(`📚 «${row.title}»`);
    this.text.line().text(StreamStatusMarks.label(row.status));
    this.labelled(
      '⏳ Период:',
      `с ${this.zone.formatDate(row.startDate)}${ended}`,
    );
    this.labelled('👥 Студентов:', String(row.students));
    this.buckets(row.outcomes);
  }

  /** Итоги за все потоки: различных студентов, исходы, отзывы ментору. */
  totals(data: Data): void {
    if (data.people !== undefined) {
      this.text
        .paragraph()
        .bold('Студентов за все потоки:')
        .text(` ${data.people}`);
      this.buckets(data.outcomes);
    }
    if (data.reviewsAsMentor !== undefined) {
      this.text
        .paragraph()
        .bold('Отзывов как ментору:')
        .text(` ${data.reviewsAsMentor}`);
    }
  }

  private buckets(buckets: readonly Bucket[]): void {
    for (const bucket of buckets) {
      this.text
        .line()
        .text(`• ${StudyOutcomeText.of(bucket)} — ${bucket.count}`);
    }
  }

  private labelled(label: string, value: string): void {
    this.text.line().bold(label).text(` ${value}`);
  }
}

/**
 * Окно «Менторство» в беседе — карточка потока, который вёл человек: статус,
 * период по зоне места беседы, студенты и их исходы словами; на первой
 * карточке — итоги за все потоки и отзывы как ментору. Только факты, без мест
 * и сравнений; строка без данных скрыта. Листание и кнопки других окон —
 * `WindowCard`; возврат — автокнопка «Назад» беседы.
 *
 * @see ../shared/window-card.test.ts
 */
export const ProfileMentoringView = ScreenPresenter.of(
  ProfileMentoringScreenDef,
  {
    render: ({ data, context }, kit) => {
      if (data === undefined) {
        return kit.message(ProfileMentoringScreenDef.label);
      }

      const label = ProfileMentoringScreenDef.label;
      const text = WindowCard.head(label, 'Поток', data.index, data.total);
      if (data.row === undefined) {
        text.paragraph().text('Потоков пока нет.');
        return kit.message(text.build(), WindowCard.rows(kit.options));
      }

      const words = new MentoringCardText(text, LocalZone.of(context.timeZone));
      words.row(data.row);
      words.totals(data);
      return kit.message(text.build(), WindowCard.rows(kit.options));
    },
  },
);
