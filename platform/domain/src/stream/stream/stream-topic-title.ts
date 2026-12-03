import type { SchoolDay } from '../school-day';

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Метка завершённого потока: пакет режет название с хвоста, метка идёт первой. */
const FINISHED_MARK = '🏁';

/**
 * Название темы потока в группе студентов (Ф6, П-3): «{название потока} ·
 * {ДД.ММ.ГГГГ дня старта}», у завершённого — «🏁 » в начале. День старта
 * приходит строкой школы `ГГГГ-ММ-ДД`: зону знает вызывающий, класс только
 * форматирует. Своей обрезки нет — лимит держит `CommunityTopics`.
 */
export class StreamTopicTitle {
  private constructor(
    private readonly title: string,
    private readonly startDay: string,
  ) {}

  /** Название темы потока: `title` — как в потоке, `startDay` — день школы `ГГГГ-ММ-ДД`. */
  static of(title: string, startDay: string): StreamTopicTitle {
    return new StreamTopicTitle(title, startDay);
  }

  /** Название темы по виду потока: день старта — день школы по зоне `schoolDay`. */
  static ofStream(
    view: { readonly title: string; readonly startDate: number },
    schoolDay: SchoolDay,
  ): StreamTopicTitle {
    return new StreamTopicTitle(view.title, schoolDay.dayOf(view.startDate));
  }

  /** Тема при создании: название потока и день его старта. */
  text(): string {
    return `${this.title} · ${this.day()}`;
  }

  /** Тема завершённого потока: метка «🏁 » в начале, без удвоения. */
  finished(): string {
    const text = this.text();
    return text.startsWith(FINISHED_MARK) ? text : `${FINISHED_MARK} ${text}`;
  }

  /** День школы `ГГГГ-ММ-ДД` → `ДД.ММ.ГГГГ`; строка не день — как есть (день дал `SchoolDay`). */
  private day(): string {
    const parts = DAY_RE.exec(this.startDay);
    return parts === null
      ? this.startDay
      : `${parts[3]}.${parts[2]}.${parts[1]}`;
  }
}
