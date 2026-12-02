import { StreamModulePickScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Выбор модуля в беседе: заголовок и подсказка к строкам; пустой список —
 * сообщение «модулей нет» (строка «Выбрать модуль» отключена с причиной —
 * вид беседы).
 */
export const StreamModulePickView = ScreenPresenter.of(
  StreamModulePickScreenDef,
  {
    render: ({ data }, kit) => {
      if (data === undefined) {
        return kit.message(StreamModulePickScreenDef.label);
      }
      const text = new TextBuilder().bold('📦 Новый поток').paragraph();
      return kit.message(
        data.modules.length === 0
          ? text.text('Опубликованных модулей нет.').build()
          : text.text('Выбери модуль курса — поток пойдёт по нему.').build(),
      );
    },
  },
);
