import { ProfileAuthoringScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { WindowCard } from '../shared/window-card';

type Item = NonNullable<DataOf<typeof ProfileAuthoringScreenDef>['item']>;

/** Черта между составом курса и его использованием. */
const DIVIDER = '—————';

/**
 * Курс: «Курс N из M: 📖 название», состав, под чертой использование — если
 * прочиталось. Строки — «подпись: значение».
 */
const writeItem = (text: TextBuilder, item: Item, counter: string): void => {
  text.paragraph();
  WindowCard.titleLine(text, counter, `📖 ${item.title}`);
  text.line().bold('📚 Модулей:').text(` ${item.modules}`);
  const { usage } = item;
  if (usage === undefined) return;
  text.line().bold('👣 Шагов:').text(` ${usage.steps}`);
  text.paragraph().text(DIVIDER).paragraph();
  text.bold('🚀 Потоков проведено:').text(` ${usage.streams}`);
  text.line().bold('🏫 Школ:').text(` ${usage.schools}`);
  text.line().bold('🧭 Менторов:').text(` ${usage.mentors}`);
};

/**
 * Окно «Авторство» в беседе — карточка курса автора: название, модулей в
 * программе и, если прочиталось, шагов, проведённых потоков, школ и менторов.
 * «Курс N из M:» — при нескольких курсах, в одной строке с названием. Листание и кнопки других окон —
 * `WindowCard`; возврат — автокнопка «Назад» беседы.
 *
 * @see ../shared/window-card.test.ts
 */
export const ProfileAuthoringView = ScreenPresenter.of(
  ProfileAuthoringScreenDef,
  {
    render: ({ data }, kit) => {
      if (data === undefined) {
        return kit.message(ProfileAuthoringScreenDef.label);
      }

      const text = new TextBuilder().bold(ProfileAuthoringScreenDef.label);
      if (data.item === undefined) {
        text.paragraph().text('Опубликованных курсов пока нет.');
        return kit.message(text.build(), WindowCard.rows(kit.options));
      }

      writeItem(
        text,
        data.item,
        WindowCard.counter('Курс', data.index, data.courses),
      );
      return kit.message(text.build(), WindowCard.rows(kit.options));
    },
  },
);
