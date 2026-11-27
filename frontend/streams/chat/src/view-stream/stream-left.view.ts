import { StreamLeftScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Прощание хаба учёбы: тот же текст, что человек видел при уходе там. */
const FAREWELL =
  'Ты покинул учёбу. Жаль, что не сложилось — возвращайся, когда будешь готов!';

/**
 * «Вы покинули учёбу» в беседе: прощание и две двери — карточка потока и
 * главное меню; прогресс сохранён, об этом говорит сам текст.
 */
export const StreamLeftView = ScreenPresenter.of(StreamLeftScreenDef, {
  render: (_view, kit) =>
    kit.message(
      new TextBuilder()
        .bold('🚪 Вы покинули учёбу')
        .paragraph()
        .text(FAREWELL)
        .build(),
    ),
});
