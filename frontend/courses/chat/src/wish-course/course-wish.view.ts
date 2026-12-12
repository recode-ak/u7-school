import { CourseWishScreenDef } from '@o-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Желание курса в беседе: текст — по состоянию желания, у ждущего анкету —
 * с числом оставшихся вопросов, если оно прочитано; варианты и «Назад» даёт
 * вид и автокнопка беседы (D-UI-108).
 */
export const CourseWishView = ScreenPresenter.of(CourseWishScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(CourseWishScreenDef.label);
    const { title, remaining } = data;
    const left =
      remaining === undefined ? '' : ` — осталось вопросов: ${remaining}`;
    const texts = {
      none: `🎓 Курс «${title}». Нажми «Хочу пройти курс» — напишем, когда откроется набор.`,
      expressed: `🎯 Желание пройти курс «${title}» зафиксировано. Напишем, когда откроется набор.`,
      pending: `📝 Анкета по курсу «${title}» ждёт ответов${left}. Пока она не завершена, твоё желание пройти курс пока не записано: приглашение на набор придёт только после анкеты.`,
      confirmed: `✅ Желание пройти курс «${title}» подтверждено анкетой. Напишем, когда откроется набор.`,
    };
    return kit.message(new TextBuilder().text(texts[data.wish]).build());
  },
});
