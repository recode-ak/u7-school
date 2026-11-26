import { ModuleWishScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Желание модуля в беседе: текст — по состоянию желания; варианты и «Назад»
 * даёт вид и автокнопка беседы (D-UI-108). Анкеты у модуля нет: `pending`
 * домен не даёт, читается как зафиксированное.
 */
export const ModuleWishView = ScreenPresenter.of(ModuleWishScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(ModuleWishScreenDef.label);
    const { title } = data;
    const text =
      data.wish === 'none'
        ? `🎓 Модуль «${title}». Нажми «Хочу пройти модуль» — напишем, когда откроется набор.`
        : `✅ Записали на модуль «${title}». Сообщим, когда откроется набор.`;
    return kit.message(new TextBuilder().text(text).build());
  },
});
