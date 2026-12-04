import { StepDoneScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { ProgressBar } from '../shared/progress-bar';

/** Текст полосы: «📊 {подпись}: [███░░░░░░░] 1/5». */
const bar = (caption: string, completed: number, total: number): string =>
  `📊 ${caption}: ${ProgressBar.of(completed, total).text}`;

/** Предупреждение вместо итога: данных нет или адрес устарел. */
const MISSING = '⚠️ Страница доступна только студенту потока';

/** Итог не сходится с деревом прогресса — показывать его нельзя. */
const STALE = '⚠️ Этот итог устарел — откройте программу';

/**
 * Итог завершения шага в беседе (Р3-5): что закончилось — урок, проект или
 * программа — и прогресс по модулю (у урока ещё и по проекту). Подписи
 * действий даёт вид по умолчанию из Def; устаревший итог — предупреждение на
 * одну строку.
 */
export const StepDoneView = ScreenPresenter.of(StepDoneScreenDef, {
  render: ({ data }, kit) => {
    if (data?.stale === true) return kit.message(STALE);
    const done = data?.done;
    if (done === undefined) return kit.message(MISSING);
    const text = new TextBuilder();
    if (done.level === 'program') {
      text.bold('🏆 Программа модуля пройдена!');
      text.line().text('Итог поставит ментор.');
    } else {
      const title = done.title;
      if (title === undefined) return kit.message(MISSING);
      if (done.level === 'lesson') {
        text.bold(`🎉 Урок «${title}» завершён!`);
      } else {
        text.bold(`🚀 Проект «${title}» завершён!`);
      }
    }
    text
      .paragraph()
      .text(
        bar('Прогресс по модулю', done.module.completed, done.module.total),
      );
    if (done.project !== undefined) {
      text
        .line()
        .text(
          bar(
            'Прогресс по проекту',
            done.project.completed,
            done.project.total,
          ),
        );
    }
    return kit.message(text.build());
  },
});
