import { CourseWishScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Желание курса в беседе: текст — по состоянию желания; варианты и «Назад»
 * даёт вид и автокнопка беседы (D-UI-108).
 */
export const CourseWishView = ScreenPresenter.of(CourseWishScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(CourseWishScreenDef.label);
    const { title } = data;
    const texts = {
      none: `🎓 Курс «${title}». Нажми «Хочу пройти курс» — напишем, когда откроется набор.`,
      expressed: `🎯 Желание пройти курс «${title}» зафиксировано. Напишем, когда откроется набор.`,
      pending: `📝 Анкета по курсу «${title}» пришла отдельным сообщением. Заполни её — и желание закрепится.`,
      confirmed: `✅ Желание пройти курс «${title}» подтверждено анкетой. Напишем, когда откроется набор.`,
    };
    return kit.message(new TextBuilder().text(texts[data.wish]).build());
  },
});
