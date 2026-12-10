import { StreamBreakdownLines, StreamStatusMarks } from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { ProfileMentoringScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { WindowCard } from '../shared/window-card';

type Data = DataOf<typeof ProfileMentoringScreenDef>;
type Row = NonNullable<Data['row']>;
type Summary = NonNullable<Data['summary']>;

/** Кнопки самой карточки потока — одним рядом, перед кнопками окон. */
const CARD_ACTIONS = ['reviews', 'students', 'stream'] as const;

/** Слова карточки «Менторство»: строка без данных не показывается. */
class MentoringCardText {
  constructor(
    private readonly text: TextBuilder,
    private readonly zone: LocalZone,
  ) {}

  /** Поток: «Поток N из M» при листании, название, статус, даты, студенты с разбивкой и отзывы. */
  row(row: Row, index: number, total: number): void {
    this.text.paragraph();
    if (total > 1) this.text.text(`Поток ${index + 1} из ${total}`).line();
    this.text.bold(`📚 «${row.title}»`);
    this.labelled('Статус:', StreamStatusMarks.label(row.status));
    this.labelled('Старт:', this.zone.formatDate(row.startDate));
    if (row.completedAt !== undefined) {
      this.labelled('Завершён:', this.zone.formatDate(row.completedAt));
    }
    this.labelled('👥 Студентов:', String(row.breakdown.total));
    this.breakdown(row.breakdown);
    if (row.reviews > 0) this.labelled('Отзывы:', String(row.reviews));
    else this.text.line().text('Отзывов нет');
  }

  /** Итоги за все потоки — на каждой карточке, над потоком. */
  summary(total: number, summary: Summary): void {
    this.text.paragraph().bold('Вёл потоков:').text(` ${total}`);
    this.labelled('Идёт сейчас:', String(summary.active));
    this.labelled('Студентов за все потоки:', String(summary.breakdown.total));
    this.breakdown(summary.breakdown);
    if (summary.reviewsAsMentor !== undefined) {
      this.labelled('Отзывов о менторе:', String(summary.reviewsAsMentor));
    }
  }

  private breakdown(breakdown: Row['breakdown']): void {
    for (const line of StreamBreakdownLines.of(breakdown)) {
      this.text.line().text(`  ${line}`);
    }
  }

  private labelled(label: string, value: string): void {
    this.text.line().bold(label).text(` ${value}`);
  }
}

/**
 * Окно «Менторство» в беседе — карточка потока, который вёл человек: статус,
 * даты по зоне места беседы, студенты и их разбивка (слова шапки «Студентов»),
 * отзывы потока; над ней — итоги за все потоки (ux §1: общая часть сверху). Только факты, без мест и
 * сравнений; строка без данных скрыта. Кнопки потока — одним рядом, листание и
 * кнопки других окон — `WindowCard`; возврат — автокнопка «Назад» беседы.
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
      const options = WindowCard.rows(kit.options, CARD_ACTIONS);
      if (data.row === undefined || data.summary === undefined) {
        const text = WindowCard.head(label, 'Поток', data.index, data.total);
        text.paragraph().text('Потоков пока нет.');
        return kit.message(text.build(), options);
      }

      const text = new TextBuilder().bold(label);
      const words = new MentoringCardText(text, LocalZone.of(context.timeZone));
      words.summary(data.total, data.summary);
      words.row(data.row, data.index, data.total);
      return kit.message(text.build(), options);
    },
  },
);
