import type { PageWindowData } from './page-window.types';

/**
 * Окно страницы списка: срез по размеру страницы и края листания. Номер за
 * концом списка прижимается к последней странице, у пустого списка страница
 * одна — листать нечего.
 */
export class PageWindow {
  private constructor() {}

  /**
   * Строки страницы `requestedPage` списка `items` по `size` строк; без номера
   * — первая страница, за концом — последняя.
   */
  static of<T>(
    items: readonly T[],
    requestedPage: number | undefined,
    size: number,
  ): PageWindowData<T> {
    const pages = Math.max(1, Math.ceil(items.length / size));
    const page = Math.min(requestedPage ?? 0, pages - 1);
    const offset = page * size;
    return { rows: items.slice(offset, offset + size), page, pages, offset };
  }

  /** Есть ли у страницы предыдущая: первая страница — край списка. */
  static hasPrev(page: number): boolean {
    return page > 0;
  }

  /** Есть ли у страницы следующая: последняя страница — край списка. */
  static hasNext(page: number, pages: number): boolean {
    return page < pages - 1;
  }
}
