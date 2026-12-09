import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  STUDY_WINDOW_ROWS_SHOWN,
  StudyRhythmDataVo,
  StudyWindowRowVo,
} from '../shared/study-window-data';
import { OtherAchievementsVo } from '../shared/window-switch-data';
import { ProfileAuthoringScreenDef } from './profile-authoring.screen';
import { ProfileMentoringScreenDef } from './profile-mentoring.screen';

const MARINA = 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301';

/** Зачисление в потоки примеров: 01.09.2026 и 02.02.2026, 15:00 по Уральску. */
const SEPTEMBER = Date.UTC(2026, 8, 1, 10);
const FEBRUARY = Date.UTC(2026, 1, 2, 10);

/** Выпуск потока примеров: 20.06.2026. */
const JUNE = Date.UTC(2026, 5, 20, 10);

/** Последнее занятие примеров: 14.10.2026. */
const OCTOBER = Date.UTC(2026, 9, 14, 10);

/**
 * Окно «🎓 Учёба»: только факты, без оценок и сравнений; строки владельца и
 * чужого одинаковы. Возврат — автокнопка «Назад» беседы.
 */
export const ProfileStudyScreenDef = ScreenDef.define({
  name: 'profileStudy',
  label: '🎓 Учёба',
  description:
    'Участия человека в потоках: исход, даты, шаги и время на шагах; итоги — в учёбе с какого дня, последнее занятие, дней занятий и ритм по неделям (от четырёх недель). Показано до десяти потоков, остальные — числом. Дата ухода не хранится, поэтому у ушедшего конца участия нет. Чтение участий обязательное: отказ — отказ экрана. Остальные достижения человека (потоки ментора, курсы и модули) читаются декоративно и дают кнопки других окон.',
  hint: 'Где и как человек учился',
  params: v.strictObject({
    userId: F.uuid('человека, чья учёба показана'),
  }),
  reads: [
    GetUserStudyUcDef,
    ListStreamsUcDef,
    ListCoursesUcDef,
    ListModulesUcDef,
  ],
  data: v.object({
    rows: v.pipe(
      v.array(StudyWindowRowVo),
      v.maxLength(STUDY_WINDOW_ROWS_SHOWN),
      v.description('Участия в порядке сводки: живые первыми, затем свежие'),
    ),
    more: F.int('Участий сверх показанных'),
    since: v.pipe(
      v.optional(F.timestamp('первого зачисления')),
      v.description('Начало учёбы; участий нет — нет'),
    ),
    lastStudyAt: v.pipe(
      v.optional(F.timestamp('последнего занятия')),
      v.description('Последнее занятие; занятий нет — нет'),
    ),
    studyDays: v.pipe(
      v.optional(F.int('Дней занятий')),
      v.description('Различных дней с занятиями по зоне школы; нет — нет'),
    ),
    otherAchievements: OtherAchievementsVo,
    rhythm: v.pipe(
      v.optional(StudyRhythmDataVo),
      v.description('Ритм занятий; период короче порога домена — нет'),
    ),
  }),
  actions: {
    mentoring: {
      label: '🧑‍🏫 Менторство',
      description:
        'Окно «Менторство» того же человека; видно, если у него есть достижение «ментор».',
      hint: 'Какие потоки вёл человек',
      to: (): readonly AnyScreenDef[] => [ProfileMentoringScreenDef],
    },
    authoring: {
      label: '✍️ Авторство',
      description:
        'Окно «Авторство» того же человека; видно, если у него есть достижение «автор».',
      hint: 'Что написал человек',
      to: (): readonly AnyScreenDef[] => [ProfileAuthoringScreenDef],
    },
  },
  examples: {
    full: {
      label: 'Много фактов',
      description: 'Живое и завершённое участие, итоги и ритм.',
      params: { userId: MARINA },
      data: {
        rows: [
          {
            title: 'Fullstack JavaScript — осень',
            status: 'active',
            enrolledAt: SEPTEMBER,
            steps: { completed: 14, total: 40 },
            studyMs: 19_800_000,
          },
          {
            title: 'Основы JavaScript — весна',
            status: 'advanced',
            enrolledAt: FEBRUARY,
            endedAt: JUNE,
            steps: { completed: 20, total: 20 },
            studyMs: 36_000_000,
          },
          { status: 'abandoned', cause: 'voluntary', enrolledAt: FEBRUARY },
        ],
        more: 2,
        since: FEBRUARY,
        lastStudyAt: OCTOBER,
        studyDays: 41,
        rhythm: { periodWeeks: 36, activeWeeks: 24, longestStreak: 9 },
      },
    },
    minimal: {
      label: 'Только зачисление',
      description:
        'Занятий ещё не было: из итогов — только начало учёбы; шагов и времени нет.',
      params: { userId: MARINA },
      data: {
        rows: [
          {
            title: 'Fullstack JavaScript — осень',
            status: 'enrolled',
            enrolledAt: SEPTEMBER,
          },
        ],
        more: 0,
        since: SEPTEMBER,
      },
    },
    empty: {
      label: 'Участий нет',
      description: 'Человек ни в одном потоке не учился: одна фраза.',
      params: { userId: MARINA },
      data: { rows: [], more: 0 },
    },
    switches: {
      label: 'Есть менторство и авторство',
      description:
        'У человека есть и другие достижения: внизу кнопки окон «Менторство» и «Авторство», своей кнопки нет.',
      params: { userId: MARINA },
      data: {
        rows: [
          {
            title: 'Fullstack JavaScript — осень',
            status: 'enrolled',
            enrolledAt: SEPTEMBER,
          },
        ],
        more: 0,
        since: SEPTEMBER,
        otherAchievements: ['mentor', 'author'],
      },
    },
  },
});
