import { ProfileAuthoringScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, type TextBuilder } from 'dmg-ui/chat-ui';
import { WindowCard } from '../shared/window-card';

type Item = NonNullable<DataOf<typeof ProfileAuthoringScreenDef>['item']>;

/** Курс: название и строки «подпись: значение»; использование — если прочиталось. */
const writeItem = (text: TextBuilder, item: Item): void => {
  text.paragraph().bold(`📚 ${item.title}`);
  text.line().bold('Модулей:').text(` ${item.modules}`);
  const { usage } = item;
  if (usage === undefined) return;
  text.line().bold('Шагов:').text(` ${usage.steps}`);
  text.line().bold('Потоков проведено:').text(` ${usage.streams}`);
  text.line().bold('Школ:').text(` ${usage.schools}`);
  text.line().bold('Менторов:').text(` ${usage.mentors}`);
};

/**
 * Окно «Авторство» в беседе — карточка курса автора: название, модулей в
 * программе и, если прочиталось, шагов, проведённых потоков, школ и менторов.
 * «Курс N из M» — при нескольких курсах. Листание и кнопки других окон —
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

      const text = WindowCard.head(
        ProfileAuthoringScreenDef.label,
        'Курс',
        data.index,
        data.courses,
      );
      if (data.item === undefined) {
        text.paragraph().text('Опубликованных курсов пока нет.');
        return kit.message(text.build(), WindowCard.rows(kit.options));
      }

      writeItem(text, data.item);
      return kit.message(text.build(), WindowCard.rows(kit.options));
    },
  },
);
