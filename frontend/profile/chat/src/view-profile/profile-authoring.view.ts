import { ProfileAuthoringScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, type TextBuilder } from 'dmg-ui/chat-ui';
import { WindowCard } from '../shared/window-card';

type Item = NonNullable<DataOf<typeof ProfileAuthoringScreenDef>['item']>;

/** Заголовок работы по виду. */
const KIND: Readonly<Record<Item['kind'], string>> = {
  course: '📚 Курс',
  module: '🧩 Модуль',
};

/** Работа: вид и название, у курса — модулей в программе, потоки. */
const writeItem = (text: TextBuilder, item: Item): void => {
  text.paragraph().bold(`${KIND[item.kind]} «${item.title}»`);
  if (item.modules !== undefined) {
    text.line().bold('Модулей в программе:').text(` ${item.modules}`);
  }
  if (item.streams !== undefined) {
    text.line().bold('Потоков по нему:').text(` ${item.streams}`);
  }
};

/**
 * Окно «Авторство» в беседе — карточка курса или опубликованного модуля
 * автора: у курса — модулей в программе, у обоих — сколько потоков по ним
 * шло; на первой карточке — сколько курсов и модулей всего. Ни тех ни
 * других — одна фраза. Листание и кнопки других окон — `WindowCard`;
 * возврат — автокнопка «Назад» беседы.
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

      const total = data.courses + data.modules;
      const label = ProfileAuthoringScreenDef.label;
      const text = WindowCard.head(label, 'Работа', data.index, total);
      if (data.item === undefined) {
        text.paragraph().text('Опубликованных курсов и модулей пока нет.');
        return kit.message(text.build(), WindowCard.rows(kit.options));
      }

      if (data.index === 0) {
        text
          .paragraph()
          .text(`Всего курсов: ${data.courses} · модулей: ${data.modules}`);
      }
      writeItem(text, data.item);
      return kit.message(text.build(), WindowCard.rows(kit.options));
    },
  },
);
