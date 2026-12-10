import {
  ProgressBar,
  StreamBreakdownLines,
  StudyDuration,
  StudyStatusLines,
} from '@u7-scl/fe-app';
import { LocalZone } from '@u7-scl/kernel';
import { StudentCardScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';

type Data = DataOf<typeof StudentCardScreenDef>;
type Student = NonNullable<Data['student']>;

/** Слово вместо имени, когда профиль студента не прочитан. */
const NO_PERSON = 'Студент';

/** Черта между сводкой потока и текущим студентом. */
const DIVIDER = '—————';

/** Заголовок входа А: сводка потока — студентов, статус и разбивка по положению. */
const addSummary = (
  text: TextBuilder,
  summary: NonNullable<Data['summary']>,
  statusLabel: string,
): void => {
  text
    .text(`Студентов — ${summary.total}`)
    .line()
    .bold('Статус потока:')
    .text(` ${statusLabel}`);
  for (const line of StreamBreakdownLines.of(summary)) {
    text.line().text(`  ${line}`);
  }
};

/** Рамка входа Б: итоги учёбы человека; строка без данных не рисуется. */
const addFrame = (
  text: TextBuilder,
  frame: NonNullable<Data['frame']>,
  zone: LocalZone,
): void => {
  const lines: [string, string][] = [
    ['📅 Учится с:', zone.formatDate(frame.since)],
  ];
  if (frame.lastStudyAt !== undefined) {
    lines.push(['🕐 Последнее занятие:', zone.formatDate(frame.lastStudyAt)]);
  }
  if (frame.studyDays !== undefined) {
    lines.push(['📆 Дней занятий:', String(frame.studyDays)]);
  }
  if (frame.rhythm !== undefined) {
    const { activeWeeks, periodWeeks, longestStreak } = frame.rhythm;
    lines.push([
      '🗓 Недель с занятиями:',
      `${activeWeeks} из ${periodWeeks} · самая долгая серия: ${longestStreak}`,
    ]);
  }
  lines.forEach(([label, value], at) => {
    if (at > 0) text.line();
    text.bold(label).text(` ${value}`);
  });
};

/**
 * Заголовок блока записи: вход А — имя студента и место «(i/N)», вход Б —
 * «Поток i из N» и название потока. Свободная функция — локальная форма текста
 * одного вида.
 */
const addHeading = (
  text: TextBuilder,
  data: NonNullable<Data>,
  student: Student,
): void => {
  const place = data.place;
  if (data.entry === 'person') {
    const at =
      place !== undefined && place.position.total > 1
        ? ` ${place.position.index + 1} из ${place.position.total}`
        : '';
    const title =
      data.streamTitle === undefined
        ? 'Поток не найден'
        : `«${data.streamTitle}»`;
    text.bold(`Поток${at}:`).text(` ${student.mark} `).bold(title);
    return;
  }
  const who = student.person === undefined ? NO_PERSON : student.person.name;
  const at =
    place !== undefined && place.position.total > 1
      ? ` (${place.position.index + 1}/${place.position.total})`
      : '';
  text.bold(`Текущий студент${at}:`).text(` ${student.mark} `).bold(who);
};

/**
 * Блок записи: заголовок, строки статуса, зачисление и выпуск, прогресс,
 * проект и урок, время на шагах, темп, отзывы. Свободная функция — локальная
 * форма текста одного вида, состояния нет.
 */
const addStudent = (
  text: TextBuilder,
  data: NonNullable<Data>,
  student: Student,
  zone: LocalZone,
): void => {
  addHeading(text, data, student);
  const status = StudyStatusLines.of(
    student.state,
    student.status,
    student.lastActivity,
    student.signs,
  );
  for (const line of status) text.line().text(line);
  text
    .line()
    .bold('⏳ Зачисление:')
    .text(` ${zone.formatDate(student.enrolledAt)}`);
  if (student.graduatedAt !== undefined) {
    text
      .line()
      .bold('🎓 Выпуск:')
      .text(` ${zone.formatDate(student.graduatedAt)}`);
  }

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
  if (student.studyMs !== undefined) {
    text
      .line()
      .bold('⏱ Время на шагах:')
      .text(` ${StudyDuration.of(student.studyMs)}`);
  }
  const pace = [
    student.medianMinutes === undefined
      ? undefined
      : `${student.medianMinutes} мин.`,
    student.category === undefined
      ? undefined
      : `${student.category.emoji} ${student.category.name}`,
  ].filter((part) => part !== undefined);
  if (pace.length > 0) {
    text
      .line()
      .bold('⏱ Типичное время на шаг:')
      .text(` ${pace.join(' · ')}`);
  }
  text.line();
  if (student.reviews > 0) text.bold('📥 Отзывы:').text(` ${student.reviews}`);
  else text.text('Отзывов нет');
};

/** Пустое состояние без студента: вход Б — участий нет; вход А — студентов нет или все выбыли. */
const emptyText = (data: NonNullable<Data>): string => {
  if (data.entry === 'person') return 'Участий в потоках пока нет.';
  return data.summary !== undefined && data.summary.total > 0
    ? 'Все студенты выбыли'
    : 'Студентов пока нет';
};

/**
 * Карточка студента в беседе, ветвление по входу. Вход А: заголовок с
 * названием потока, сводка (сколько, статус, ненулевые строки положения),
 * под чертой «Текущий студент (i/N)» и его блок. Вход Б: «Студенчество», рамка
 * итогов учёбы человека, под чертой «Поток i из N» и блок записи. Строки без
 * данных не рисуются. Данные и кнопки готовит код экрана; здесь только текст
 * и ряды: листание, затем окна «Менторство» и «Авторство».
 *
 * @see ./student-card.view.test.ts
 */
export const StudentCardView = ScreenPresenter.of(StudentCardScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StudentCardScreenDef.label);
    const zone = LocalZone.of(context.timeZone);
    const text = new TextBuilder();
    if (data.entry === 'person') {
      text.bold('🎓 Студенчество');
      if (data.frame !== undefined) {
        text.paragraph();
        addFrame(text, data.frame, zone);
      }
    } else {
      text.bold(`👥 Студенты — «${data.streamTitle ?? ''}»`).paragraph();
      if (data.summary !== undefined) {
        addSummary(text, data.summary, data.statusLabel ?? '');
      }
    }

    if (data.student === undefined) {
      text.paragraph().text(emptyText(data));
    } else {
      text.paragraph().text(DIVIDER).paragraph();
      addStudent(text, data, data.student, zone);
    }
    return kit.message(
      text.build(),
      ViewRows.of(kit.options)
        .join('pages', ['prev', 'next'])
        .join('windows', ['mentoring', 'authoring']).options,
    );
  },
});
