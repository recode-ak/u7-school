import { StageCardScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { ChildRows } from '../shared/child-rows';
import { CoursesCrumbs } from '../shared/courses-crumbs';

/**
 * Карточка этапа в беседе: крошки и модули этапа. Этапа нет в программе
 * курса (адрес устарел) — отметка вместо карточки, «Назад» даёт
 * беседа (D-UI-108).
 */
export const StageCardView = ScreenPresenter.of(StageCardScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StageCardScreenDef.label);
    const stage = data.stage;
    if (stage === undefined) {
      return kit.message('⚠️ Этап не найден или недоступен');
    }
    const text = ChildRows.modules('Модули этапа', stage.modules).write(
      CoursesCrumbs.of(
        { level: 'stage', title: stage.title, position: stage.position },
        stage.crumbs,
      ).write(new TextBuilder()),
    );
    return kit.message(
      text.build(),
      ViewRows.of(kit.options).join('pages', ['prev', 'next']).options,
    );
  },
});
