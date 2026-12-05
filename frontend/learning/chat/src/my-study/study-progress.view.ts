import { LocalZone } from '@u7-scl/kernel';
import { StudyProgressScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { ProgressBar } from '../shared/progress-bar';

/** Своей записи в этом потоке нет: ментору и гостю прогресс не показывается. */
const MISSING = '⚠️ Страница доступна только студенту потока';

/**
 * Подпись категории времени по её прозвищу: диапазон минут на шаг. Прозвища —
 * словарь домена (`TimeCategory.name`), его экран не переводит.
 */
const CATEGORY_DESCS: Readonly<Record<string, string>> = {
  Бегун: '< 1 мин.',
  Спринтер: '< 5 мин.',
  Вдумчивый: '< 15 мин.',
  Исследователь: '> 15 мин.',
};

/**
 * Строка полосы с процентом: «📊 Пройдено шагов: [██░░] 1/5 | 20%».
 * Свободная функция — локальная форма строки полосы, состояния нет.
 */
const bar = (caption: string, completed: number, total: number): string => {
  const progress = ProgressBar.of(completed, total);
  return `📊 ${caption}: ${progress.text} | ${progress.percent}%`;
};

/**
 * «Мой прогресс» в беседе (паритет с S06): общий прогресс шагов и проектов,
 * текущий этап (пока программа не пройдена), темп и усидчивость — число
 * занятий, доля закрытых не самим и медиана; отдельной группой — категории
 * с подписями-диапазонами; дата записи по зоне места. Счётчика дней
 * нет: у вида нет часов. Данных нет — одна строка предупреждения:
 * что и кому показывать, решает код экрана (`study-progress.scode.ts`).
 */
export const StudyProgressView = ScreenPresenter.of(StudyProgressScreenDef, {
  render: ({ data, context }, kit) => {
    const progress = data?.progress;
    if (progress === undefined) return kit.message(TextBuilder.of(MISSING));
    const zone = LocalZone.of(context.timeZone);
    const text = new TextBuilder()
      .bold(`📊 Мой прогресс — ${progress.title}`)
      .paragraph()
      .bold('Общий прогресс:')
      .line()
      .text(
        bar('Пройдено шагов', progress.module.completed, progress.module.total),
      )
      .line()
      .text(
        `📁 Проекты курса: ${progress.projects.completed} из ${progress.projects.total} пройдено`,
      );
    const project = progress.currentProject;
    if (project !== undefined) {
      text
        .paragraph()
        .bold('Текущий этап:')
        .line()
        .text(`📁 Проект: «${project.title}»`);
      if (progress.currentLesson !== undefined) {
        text.line().text(`📝 Урок: «${progress.currentLesson.title}»`);
      }
      text
        .line()
        .text(bar('Прогресс по проекту', project.completed, project.total));
    }
    text.paragraph().bold('Темп и усидчивость:');
    text.line().text(`🗓 Занятий: ${progress.sessions.count}`);
    const unclosed = progress.sessions.unclosedPercent;
    if (unclosed !== null) {
      text.line().text(`⏱ Не закрыто самим: ${unclosed}% закрытых занятий`);
    } else if (progress.sessions.count > 0) {
      text
        .line()
        .text(
          '⏱ Доля незакрытых пока не считается: нет закрытых занятий (восстановленные по отметкам не в счёт)',
        );
    }
    if (progress.medianMinutes !== undefined) {
      text
        .line()
        .text(
          `⏱ Типичное время на шаг (по занятиям): ${progress.medianMinutes} мин.`,
        );
    }
    if (progress.categories.length > 0) {
      text.paragraph().bold('Шаги по времени:');
    }
    for (const category of progress.categories) {
      text
        .line()
        .text(
          `${category.emoji} ${category.name} (${CATEGORY_DESCS[category.name] ?? ''}): ${category.count} шаг(ов)`,
        );
    }
    if (progress.enrolledAt !== undefined) {
      text
        .paragraph()
        .text(`📅 В обучении: с ${zone.formatDate(progress.enrolledAt)}`);
    }
    return kit.message(text.build());
  },
});
