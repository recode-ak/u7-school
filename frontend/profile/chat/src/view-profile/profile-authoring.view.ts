import { ProfileAuthoringScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

type List = DataOf<typeof ProfileAuthoringScreenDef>['courses'];

/**
 * Окно «Авторство» в беседе: число и названия курсов и опубликованных
 * модулей; пустой список скрыт, а когда нет ни тех ни других — одна фраза.
 * Возврат — автокнопка «Назад» беседы.
 *
 * @see ./profile-authoring.view.test.ts
 */
export const ProfileAuthoringView = ScreenPresenter.of(
  ProfileAuthoringScreenDef,
  {
    render: ({ data }, kit) => {
      if (data === undefined) {
        return kit.message(ProfileAuthoringScreenDef.label);
      }

      const text = new TextBuilder().bold(ProfileAuthoringScreenDef.label);
      const section = (head: string, list: List) => {
        if (list.total === 0) return;
        text.paragraph().bold(head).text(` ${list.total}`);
        for (const title of list.titles) text.line().text(`• «${title}»`);
        const more = list.total - list.titles.length;
        if (more > 0) text.line().text(`… и ещё ${more}`);
      };
      section('📚 Курсов:', data.courses);
      section('🧩 Модулей:', data.modules);
      if (data.courses.total === 0 && data.modules.total === 0) {
        text.paragraph().text('Опубликованных курсов и модулей пока нет.');
      }
      return kit.message(text.build(), kit.options);
    },
  },
);
