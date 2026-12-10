import {
  ModuleOutcomeWords,
  ProgressBar,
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

/** Строки итогов в порядке показа: подпись и поле сводки; слова итога — `ModuleOutcomeWords`. */
const OUTCOME_LINES: readonly {
  readonly label: string;
  readonly field: 'passed' | 'notMastered' | 'unfinished' | 'left';
}[] = [
  { label: `✅ ${ModuleOutcomeWords.of('advanced')}:`, field: 'passed' },
  {
    label: `🟡 ${ModuleOutcomeWords.of('not_advanced')}:`,
    field: 'notMastered',
  },
  { label: `❌ ${ModuleOutcomeWords.of('unfinished')}:`, field: 'unfinished' },
  { label: '🚪 выбыли:', field: 'left' },
];

/**
 * Сводка потока: сколько студентов, статус потока и разбивка по положению —
 * только ненулевые строки. Ждущие итога входят в учащихся — названы в той же
 * строке. Свободная функция — локальная форма текста одного вида.
 */
const addSummary = (text: TextBuilder, data: NonNullable<Data>): void => {
  const { summary } = data;
  text
    .text(`Студентов — ${summary.total}`)
    .line()
    .bold('Статус потока:')
    .text(` ${data.statusLabel}`);
  if (summary.studying > 0) {
    text.line().text(`  📚 учатся: ${summary.studying}`);
    if (summary.awaitingOutcome > 0) {
      text.text(` (из них ⏳ ждут итога: ${summary.awaitingOutcome})`);
    }
  }
  for (const item of OUTCOME_LINES) {
    if (summary[item.field] > 0) {
      text.line().text(`  ${item.label} ${summary[item.field]}`);
    }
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
