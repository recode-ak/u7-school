import { LessonCardScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';
import { ChildRows } from '../shared/child-rows';
import { CoursesCrumbs } from '../shared/courses-crumbs';

/**
 * Карточка урока в беседе: крошки с проектом и шаги урока со значком
 * статуса — внутрь шага не заходят. Урока нет в проекте — отметка вместо
 * карточки, «Назад» даёт беседа (D-UI-108).
 */
export const LessonCardView = ScreenPresenter.of(LessonCardScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(LessonCardScreenDef.label);
    const lesson = data.lesson;
    if (lesson === undefined) {
      return kit.message('⚠️ Урок не найден или недоступен');
    }
    const text = ChildRows.steps(lesson.steps).write(
      CoursesCrumbs.of(
        { level: 'lesson', title: lesson.title, position: lesson.position },
        lesson.crumbs,
      ).write(new TextBuilder()),
    );
    return kit.message(
      text.build(),
      ViewRows.of(kit.options).join('pages', ['prev', 'next']).options,
    );
  },
});
