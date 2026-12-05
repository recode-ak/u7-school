import { ModuleCardScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { ChildRows } from '../shared/child-rows';
import { CoursesCrumbs } from '../shared/courses-crumbs';

/**
 * Карточка модуля в беседе: крошки с этапом (если у курса этапы) и проекты
 * модуля. Модуля нет в программе курса — отметка вместо карточки,
 * «Назад» даёт беседа (D-UI-108).
 */
export const ModuleCardView = ScreenPresenter.of(ModuleCardScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(ModuleCardScreenDef.label);
    const module = data.module;
    if (module === undefined) {
      return kit.message('⚠️ Модуль не найден или недоступен');
    }
    const text = ChildRows.projects(module.projects).write(
      CoursesCrumbs.of(
        { level: 'module', title: module.title, position: module.position },
        module.crumbs,
      ).write(new TextBuilder()),
    );
    return kit.message(
      text.build(),
      ViewRows.of(kit.options).join('pages', ['prev', 'next']).options,
    );
  },
});
