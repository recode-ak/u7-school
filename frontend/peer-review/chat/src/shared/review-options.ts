import type { ViewOption } from 'dmg-ui/chat-ui';

/** Варианты экрана отзывов: что оставить из вариантов по умолчанию. */
export class ReviewOptions {
  private constructor(private readonly items: readonly ViewOption[]) {}

  static of(options: readonly ViewOption[]): ReviewOptions {
    return new ReviewOptions(options);
  }

  /** Без варианта действия с этим именем. */
  without(name: string): ReviewOptions {
    return new ReviewOptions(
      this.items.filter((option) => !ReviewOptions.named(option, name)),
    );
  }

  /**
   * «↩️ Мои отзывы» — только когда «Назад» беседы нет (вход по ссылке или
   * коду): иначе возврат уже предложен, а лишняя кнопка уводит с пути.
   */
  hubWithoutBack(): ReviewOptions {
    return this.hasBack() ? this.without('hub') : this;
  }

  /** Путь беседы не пуст: «Назад» предложен. */
  hasBack(): boolean {
    return this.items.some((option) => option.kind === 'back');
  }

  list(): readonly ViewOption[] {
    return this.items;
  }

  private static named(option: ViewOption, name: string): boolean {
    return 'name' in option && option.name === name;
  }
}
