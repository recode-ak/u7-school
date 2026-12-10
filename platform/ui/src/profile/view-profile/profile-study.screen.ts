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
  StudyRhythmDataVo,
  StudyWindowRowVo,
} from '../shared/study-window-data';
import { WindowIndexVo, WindowPageParam } from '../shared/window-page-data';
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

/** Участие примеров: живое, с шагами и временем. */
const AUTUMN = {
  title: 'Fullstack JavaScript — осень',
  status: 'active',
  enrolledAt: SEPTEMBER,
  steps: { completed: 14, total: 40 },
  studyMs: 19_800_000,
} as const;

/**
 * Окно «🎓 Студенчество»: по карточке на поток, где человек учился, — только
 * факты, без оценок и сравнений; строки владельца и чужого одинаковы. Итоги
 * учёбы — на первой карточке. Возврат — автокнопка «Назад» беседы.
 */
export const ProfileStudyScreenDef = ScreenDef.define({
  name: 'profileStudy',
  label: '🎓 Студенчество',
  description:
    'Участия человека в потоках по одной карточке, живые первыми, затем свежие: поток, исход, даты, шаги и время на шагах; «Поток N из M» и листание. На первой карточке — итоги: в учёбе с какого дня, последнее занятие, дней занятий и ритм по неделям (от четырёх недель). Дата ухода не хранится, поэтому у ушедшего конца участия нет. Чтение участий обязательное: отказ — отказ экрана. Остальные участия человека (потоки ментора, курсы и модули) читаются декоративно и дают кнопки других окон.',
  hint: 'Где и как человек учился',
  params: v.strictObject({
    userId: F.uuid('человека, чья учёба показана'),
    page: WindowPageParam,
  }),
  reads: [
    GetUserStudyUcDef,
    ListStreamsUcDef,
    ListCoursesUcDef,
    ListModulesUcDef,
  ],
  data: v.object({
    row: v.pipe(
      v.optional(StudyWindowRowVo),
      v.description('Показанное участие; участий нет — нет'),
    ),
    index: WindowIndexVo,
    total: F.int('Участий человека в потоках'),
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
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущий поток того же человека.',
      hint: 'Вернуться к более свежему потоку',
      to: (): readonly AnyScreenDef[] => [ProfileStudyScreenDef],
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующий поток того же человека.',
      hint: 'Показать более ранний поток',
      to: (): readonly AnyScreenDef[] => [ProfileStudyScreenDef],
    },
    mentoring: {
      label: '🧭 Менторство',
      description:
        'Окно «Менторство» того же человека; видно, если он вёл потоки.',
      hint: 'Какие потоки вёл человек',
      to: (): readonly AnyScreenDef[] => [ProfileMentoringScreenDef],
    },
    authoring: {
      label: '✍️ Авторство',
      description:
        'Окно «Авторство» того же человека; видно, если он писал курсы или модули.',
      hint: 'Что написал человек',
      to: (): readonly AnyScreenDef[] => [ProfileAuthoringScreenDef],
    },
  },
  examples: {
    first: {
      label: 'Первый поток из трёх',
      description:
        'Живое участие и итоги учёбы: с какого дня, последнее занятие, дни и ритм; листать можно вперёд.',
      params: { userId: MARINA, page: 0 },
      data: {
        row: AUTUMN,
        index: 0,
        total: 3,
        since: FEBRUARY,
        lastStudyAt: OCTOBER,
        studyDays: 41,
        rhythm: { periodWeeks: 36, activeWeeks: 24, longestStreak: 9 },
      },
    },
    finished: {
      label: 'Пройденный поток',
      description:
        'Вторая карточка: выпуск с датой конца, все шаги; итогов нет — они на первой.',
      params: { userId: MARINA, page: 1 },
      data: {
        row: {
          title: 'Основы JavaScript — весна',
          status: 'advanced',
          enrolledAt: FEBRUARY,
          endedAt: JUNE,
          steps: { completed: 20, total: 20 },
          studyMs: 36_000_000,
        },
        index: 1,
        total: 3,
      },
    },
    left: {
      label: 'Ушёл сам',
      description:
        'Последняя карточка: поток не найден, ушёл сам — без названия и конца участия.',
      params: { userId: MARINA, page: 2 },
      data: {
        row: { status: 'abandoned', cause: 'voluntary', enrolledAt: FEBRUARY },
        index: 2,
        total: 3,
      },
    },
    minimal: {
      label: 'Только зачисление',
      description:
        'Единственный поток, занятий ещё не было: из итогов — только начало учёбы; шагов и времени нет.',
      params: { userId: MARINA, page: 0 },
      data: {
        row: {
          title: 'Fullstack JavaScript — осень',
          status: 'enrolled',
          enrolledAt: SEPTEMBER,
        },
        index: 0,
        total: 1,
        since: SEPTEMBER,
      },
    },
    empty: {
      label: 'Участий нет',
      description: 'Человек ни в одном потоке не учился: одна фраза.',
      params: { userId: MARINA, page: 0 },
      data: { index: 0, total: 0 },
    },
    switches: {
      label: 'Есть менторство и авторство',
      description:
        'У человека есть и другие участия: внизу кнопки окон «Менторство» и «Авторство», своей кнопки нет.',
      params: { userId: MARINA, page: 0 },
      data: {
        row: AUTUMN,
        index: 0,
        total: 1,
        since: SEPTEMBER,
        otherAchievements: ['mentor', 'author'],
      },
    },
  },
});
