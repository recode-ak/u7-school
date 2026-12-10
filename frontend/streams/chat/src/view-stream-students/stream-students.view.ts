import {
  ProgressBar,
  StreamBreakdownLines,
  StudyStatusLines,
} from '@u7-scl/fe-app';
import { StreamStudentsScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';

type Data = DataOf<typeof StreamStudentsScreenDef>;
type Student = NonNullable<Data['student']>;

/** Слово вместо имени, когда профиль студента не прочитан. */
const NO_PERSON = 'Студент';

/** Черта между сводкой потока и текущим студентом. */
const DIVIDER = '—————';

/**
 * Сводка потока: сколько студентов, статус потока и разбивка по положению
 * (`StreamBreakdownLines`). Свободная функция — локальная форма текста одного
 * вида.
 */
const addSummary = (text: TextBuilder, data: NonNullable<Data>): void => {
  text
    .text(`Студентов — ${data.summary.total}`)
    .line()
    .bold('Статус потока:')
    .text(` ${data.statusLabel}`);
  for (const line of StreamBreakdownLines.of(data.summary)) {
    text.line().text(`  ${line}`);
  }
};

/**
 * Блок студента: заголовок, строки статуса, прогресс, проект и урок, темп.
 * Свободная функция — локальная форма текста одного вида, состояния нет.
 */
const addStudent = (
  text: TextBuilder,
  student: Student,
  place: Data['place'],
): void => {
  const who = student.person === undefined ? NO_PERSON : student.person.name;
  const at =
    place !== undefined && place.position.total > 1
      ? ` (${place.position.index + 1}/${place.position.total})`
      : '';
  text.bold(`Текущий студент${at}:`).text(` ${student.mark} `).bold(who);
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
    .bold('Прогресс по модулю:')
    .text(` ${module.text} · ${module.percent}%`)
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
 * потоку (сколько, статус потока, ненулевые строки положения), под чертой —
 * «Текущий студент (i/N)» и его блок или пустое состояние. Строки без данных
 * не рисуются. Данные и кнопки готовит код экрана; здесь только текст и ряд
 * листания.
 */
export const StreamStudentsView = ScreenPresenter.of(StreamStudentsScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamStudentsScreenDef.label);
    const { summary } = data;
    const text = new TextBuilder()
      .bold(`${StreamStudentsScreenDef.label} — «${data.streamTitle}»`)
      .paragraph();
    addSummary(text, data);

    if (data.student === undefined) {
      text
        .paragraph()
        .text(
          summary.total === 0 ? 'Студентов пока нет' : 'Все студенты выбыли',
        );
    } else {
      text.paragraph().text(DIVIDER).paragraph();
      addStudent(text, data.student, data.place);
    }
    return kit.message(
      text.build(),
      ViewRows.of(kit.options).join('pages', ['prev', 'next']).options,
    );
  },
});
