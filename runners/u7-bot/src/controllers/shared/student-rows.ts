import {
  GetStudentProgressUcDef,
  type LagLevel,
  type Progress,
  type StudentCard,
  type StudentView,
  type TimeCategory,
} from '@u7-scl/domain/stream/contract';
import type { DomainError } from 'dmg-core';
import type { StreamDispatch } from '../../core/stream-dispatch.types';

/** Студент потока в списке: запись, имя, прогресс и темп (проекции `getStudentProgress`). */
export interface StudentRow {
  student: StudentView;
  name: string;
  progress: Progress;
  medianTimeMinutes: number | null;
  /** Преобладающая категория времени на шаг; нет завершённых шагов — null. */
  dominantCategory: TimeCategory | null;
  lagLevel: LagLevel;
}

/** Признаки исхода записи: три итога модуля и признаки ухода. */
type OutcomeSigns = StudentView['outcome']['signs'];

/** Значок и подпись итога модуля: у трёх итогов — свои (Д-2). */
const OUTCOME_MARKS = {
  passed: { icon: '✅', label: 'окончил' },
  not_mastered: { icon: '🟡', label: 'пройден, но не освоен' },
  unfinished: { icon: '❌', label: 'не пройден' },
} as const;

/** Признаки итогов модуля — в порядке поиска; один из трёх есть у завершённой записи. */
const MODULE_SIGNS = ['passed', 'not_mastered', 'unfinished'] as const;

/**
 * Отметка итога модуля — значок и подпись — по признакам записи. Запись без
 * признака итога пройденной не считается: ей отвечает «не пройден», пocледний
 * из трёх итогов (Д-2).
 */
function outcomeMark(signs: OutcomeSigns) {
  const sign = MODULE_SIGNS.find((candidate) => signs.includes(candidate));
  return sign === undefined ? OUTCOME_MARKS.unfinished : OUTCOME_MARKS[sign];
}

/** Иконка исхода студента (оформление): у трёх итогов модуля — свои значки. */
export function outcomeIcon(student: StudentView): string {
  const { category, signs } = student.outcome;
  switch (category) {
    case 'completed':
      return outcomeMark(signs).icon;
    case 'abandoned':
      return '🚫';
    case 'in_progress':
      return '🟢';
  }
}

/**
 * Подпись исхода студента по трём итогам модуля (spec.md ФР-2): «окончил»,
 * «пройден, но не освоен», «не пройден»; уход — «забросил», «не начал»,
 * «покинул сам», «снят ментором»; живая запись — «учится».
 */
export function outcomeLabel(student: StudentView): string {
  const { category, signs } = student.outcome;
  switch (category) {
    case 'completed':
      return outcomeMark(signs).label;
    case 'abandoned':
      // Приоритет «не начал» над причиной ухода
      if (signs.includes('never_started')) return 'не начал';
      if (signs.includes('left_voluntarily')) return 'покинул сам';
      if (signs.includes('removed_by_mentor')) return 'снят ментором';
      // Легаси: abandoned с шагами, причина неизвестна
      return 'забросил';
    case 'in_progress':
      return 'учится';
  }
}

/** Маркер отставания с учётом исхода студента. */
export function lagMarker(lagLevel: LagLevel, student: StudentView): string {
  if (student.outcome.category !== 'in_progress') return outcomeIcon(student);
  if (lagLevel === 'critical') return '🛑';
  if (lagLevel === 'lagging') return '⚠️';
  return '🏃';
}

/** Преобладающая категория времени из карточки: больше всего шагов, при равенстве — первая. */
function dominantOf(card: StudentCard): TimeCategory | null {
  const top = [...card.timeCategories].sort((a, b) => b.count - a.count)[0];
  return top && top.count > 0 ? top : null;
}

/**
 * Строки списка студентов: по каждому участнику — `getStudentProgress`
 * (запись, прогресс модуля, темп) и имя. Отставание берётся из `roster`
 * состава потока (медиана по учащимся). Отказ расчёта — отказ всего списка.
 */
export async function loadStudentRows(
  dispatch: StreamDispatch,
  userName: (userId: string) => Promise<string>,
  members: ReadonlyArray<{ studentId: string; userId: string }>,
  lagById: ReadonlyMap<string, LagLevel>,
): Promise<
  { ok: true; rows: StudentRow[] } | { ok: false; error: DomainError }
> {
  const rows: StudentRow[] = [];
  for (const member of members) {
    const loaded = await dispatch(
      GetStudentProgressUcDef.command({ studentId: member.studentId }),
    );
    if (!loaded.ok) return { ok: false, error: loaded.error };
    const { student, progress } = loaded.value;
    rows.push({
      student,
      name: await userName(member.userId),
      progress: progress?.module ?? { completed: 0, total: 0, percent: 0 },
      medianTimeMinutes: progress?.card.medianTimeMinutes ?? null,
      dominantCategory: progress ? dominantOf(progress.card) : null,
      lagLevel: lagById.get(member.studentId) ?? 'on_track',
    });
  }
  return { ok: true, rows };
}
