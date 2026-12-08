import { ProgressBar, StudyStatusLines } from '@u7-scl/fe-app';
import { StreamStudentsScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';

type Data = DataOf<typeof StreamStudentsScreenDef>;
type Summary = Data['summary'];
type Student = NonNullable<Data['student']>;

/** Строки итогов в порядке показа: подпись и поле сводки. */
const OUTCOME_LINES: readonly {
  readonly label: string;
  readonly field: Exclude<keyof Summary, 'total' | 'studying' | 'left'>;
}[] = [
  { label: '⏳ ждут итога:', field: 'awaitingOutcome' },
  { label: '✅ модуль пройден:', field: 'passed' },
  { label: '🟡 пройден, но не освоен:', field: 'notMastered' },
  { label: '❌ не пройден:', field: 'unfinished' },
];

/**
 * Блок студента: заголовок, строки статуса, прогресс, проект и урок, темп.
 * Свободная функция — локальная форма текста одного вида, состояния нет.
 */
const addStudent = (
  text: TextBuilder,
  student: Student,
  place: Data['place'],
): void => {
  text.bold(`${student.mark} ${student.name}`);
  if (place !== undefined && place.position.total > 1) {
    text.text(`  ${place.position.index + 1}/${place.position.total}`);
  }
  const status = StudyStatusLines.of(
    student.state,
    student.status,
    student.lastActivity,
    student.signs,
  );
  for (const line of status) text.line().text(line);

  const module = ProgressBar.of(student.module.completed, student.module.total);
  text
    .paragraph()
    .bold('Модуль:')
    .text(` ${module.text} | ${module.percent}%`)
    .line()
    .bold('📁 Проекты:')
    .text(` ${student.projects.completed} из ${student.projects.total}`);

  const project = student.currentProject;
  if (project !== undefined) {
    text
      .line()
      .bold(`Проект «${project.title}»:`)
      .text(` ${project.completed}/${project.total}`);
  }
  if (student.currentLesson !== undefined) {
    text.line().bold('Урок:').text(` «${student.currentLesson.title}»`);
  }
  if (student.medianMinutes !== undefined) {
    text
      .line()
      .bold('⏱ Типичное время на шаг:')
      .text(` ${student.medianMinutes} мин.`);
  }
  if (student.category !== undefined) {
    text.line().text(`${student.category.emoji} ${student.category.name}`);
  }
};

/**
 * Карточка студентов потока в беседе: заголовок с названием, сводка по всему
 * потоку, итоги — только ненулевые, блок заявок (только управляющему и при
 * непустом списке; кнопки строк — действие строки, вид их не рисует), затем блок
 * одного студента с местом «i/N» или пустое состояние. Строки без данных не рисуются. Данные и кнопки
 * готовит код экрана; здесь только текст и ряд листания.
 */
export const StreamStudentsView = ScreenPresenter.of(StreamStudentsScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamStudentsScreenDef.label);
    const { summary } = data;
    const text = new TextBuilder()
      .bold(`${StreamStudentsScreenDef.label} — «${data.streamTitle}»`)
      .paragraph()
      .text(
        `Студентов ${summary.total}, учатся ${summary.studying}, выбыли ${summary.left}`,
      );

    const outcomes = OUTCOME_LINES.filter((item) => summary[item.field] > 0);
    outcomes.forEach((item, i) => {
      if (i === 0) text.line();
      else text.text(' · ');
      text.bold(item.label).text(` ${summary[item.field]}`);
    });

    if (data.requests !== undefined) {
      text
        .paragraph()
        .bold('📨 Заявки:')
        .text(` ${data.requests.total}`)
        .line()
        .text('Открой заявку, чтобы принять её или отклонить с причиной.');
      if (data.requests.total > data.requests.rows.length) {
        text
          .line()
          .text(
            `Показаны первые ${data.requests.rows.length}, остальные появятся после решения.`,
          );
      }
    }

    if (data.student === undefined) {
      text
        .paragraph()
        .text(
          summary.total === 0 ? 'Студентов пока нет' : 'Все студенты выбыли',
        );
    } else {
      text.paragraph();
      addStudent(text, data.student, data.place);
    }
    return kit.message(
      text.build(),
      ViewRows.of(kit.options).join('pages', ['prev', 'next']).options,
    );
  },
});
