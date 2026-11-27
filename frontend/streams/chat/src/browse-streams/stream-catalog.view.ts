import { StreamCatalogScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Заголовок каталога: таких потоков нет, но завершённые и архивные есть. */
const ONLY_HIDDEN = '📚 Нет активных потоков';

/** Заголовок каталога: потоков нет вовсе. */
const EMPTY = '📚 Нет доступных потоков';

/**
 * Каталог потоков в беседе: заголовок, строки списка с пометкой статуса,
 * легенда под ним. Подписи строк и легенду готовит код экрана; варианты
 * строк и переключателей — вид беседы.
 */
export const StreamCatalogView = ScreenPresenter.of(StreamCatalogScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamCatalogScreenDef.label);
    if (data.streams.length === 0) {
      const title =
        data.moreCompleted || data.moreArchived ? ONLY_HIDDEN : EMPTY;
      return kit.message(
        new TextBuilder().bold(title).paragraph().text(data.legend).build(),
      );
    }
    return kit.message(
      new TextBuilder()
        .bold(StreamCatalogScreenDef.label)
        .paragraph()
        .text(data.legend)
        .build(),
    );
  },
});
