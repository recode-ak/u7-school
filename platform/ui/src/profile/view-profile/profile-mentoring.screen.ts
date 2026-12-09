import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { ListReviewsAboutUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserMentoringUcDef,
  GetUserStudyUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  MENTORING_ROWS_SHOWN,
  MentoringRowVo,
  OutcomeBucketVo,
  StatusCountVo,
} from '../shared/mentoring-data';
import { OtherAchievementsVo } from '../shared/window-switch-data';
import { ProfileAuthoringScreenDef } from './profile-authoring.screen';
import { ProfileStudyScreenDef } from './profile-study.screen';

const MARINA = 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301';

/** Старты и завершения потоков примеров. */
const MARCH = Date.UTC(2026, 2, 1, 5);
const SEPTEMBER = Date.UTC(2026, 8, 1, 5);
const JUNE = Date.UTC(2026, 5, 20, 10);
const DECEMBER = Date.UTC(2026, 11, 20, 10);

/**
 * Окно «🧑‍🏫 Менторство» карточки человека: потоки, которые он вёл, и исходы
 * студентов — числами, без мест и сравнений. Идентичностей студентов и
 * идентификаторов потоков в данных нет.
 */
export const ProfileMentoringScreenDef = ScreenDef.define({
  name: 'profileMentoring',
  label: '🧑‍🏫 Менторство',
  description:
    'Сколько потоков вёл человек (по статусам), за какой период, сколько различных студентов и чем у них закончилась учёба; до пяти потоков строками с датами, числом студентов и исходами, остальные — числом. «Отзывов как ментору» — число отзывов студентов о нём; нет таких или чтение не удалось — строки нет. `getUserMentoring` обязательно: отказ — отказ экрана; `listReviewsAbout` декоративно. Остальные достижения человека (участия, курсы и модули) читаются декоративно и дают кнопки других окон.',
  hint: 'Какие потоки вёл человек и как они закончились',
  params: v.strictObject({
    userId: F.uuid('человека, чьё менторство показано'),
  }),
  reads: [
    GetUserMentoringUcDef,
    ListReviewsAboutUcDef,
    GetUserStudyUcDef,
    ListCoursesUcDef,
    ListModulesUcDef,
  ],
  data: v.object({
    total: F.int('Потоков, которые вёл человек'),
    byStatus: v.pipe(
      v.array(StatusCountVo),
      v.description(
        'Потоков по статусам: набор, идёт, завершён, архив; нулевые не отдаются',
      ),
    ),
    since: v.pipe(
      v.optional(F.timestamp('старта первого потока')),
      v.description('Начало периода; потоков нет — нет'),
    ),
    until: v.pipe(
      v.optional(F.timestamp('завершения последнего потока')),
      v.description('Конец периода — только когда завершены все потоки'),
    ),
    people: v.pipe(
      v.optional(F.int('Различных студентов')),
      v.description('Различных людей среди участников всех потоков'),
    ),
    outcomes: v.pipe(
      v.array(OutcomeBucketVo),
      v.description('Исходы всех студентов; нулевые не отдаются'),
    ),
    otherAchievements: OtherAchievementsVo,
    streams: v.object({
      rows: v.pipe(
        v.array(MentoringRowVo),
        v.maxLength(MENTORING_ROWS_SHOWN),
        v.description('Потоки: свежие по старту сверху'),
      ),
      more: F.int('Потоков сверх показанных'),
    }),
    reviewsAsMentor: v.pipe(
      v.optional(F.int('Отзывов студентов о человеке как о менторе')),
      v.description('Число отзывов студентов о нём; ноль или отказ — нет'),
    ),
  }),
  actions: {
    study: {
      label: '🎓 Учёба',
      description:
        'Окно «Учёба» того же человека; видно, если у него есть достижение «студент».',
      hint: 'Где и как человек учился',
      to: (): readonly AnyScreenDef[] => [ProfileStudyScreenDef],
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
      label: 'Много потоков',
      description:
        'Шесть потоков: пять строками и «ещё 1»; период, студенты, исходы и отзывы.',
      params: { userId: MARINA },
      data: {
        total: 6,
        byStatus: [
          { status: 'active', count: 1 },
          { status: 'completed', count: 4 },
          { status: 'archived', count: 1 },
        ],
        since: MARCH,
        people: 31,
        outcomes: [
          { status: 'advanced', count: 20 },
          { status: 'not_advanced', count: 4 },
          { status: 'abandoned', cause: 'voluntary', count: 5 },
          { status: 'active', count: 2 },
        ],
        streams: {
          rows: [
            {
              title: 'Fullstack JavaScript — осень',
              status: 'active',
              startDate: SEPTEMBER,
              students: 8,
              outcomes: [
                { status: 'active', count: 6 },
                { status: 'abandoned', cause: 'by_mentor', count: 2 },
              ],
            },
            ...[4, 3, 2, 1].map((n) => ({
              title: `Основы JavaScript — поток ${n}`,
              status: 'completed' as const,
              startDate: MARCH,
              completedAt: JUNE,
              students: 6,
              outcomes: [
                { status: 'advanced' as const, count: 5 },
                { status: 'not_advanced' as const, count: 1 },
              ],
            })),
          ],
          more: 1,
        },
        reviewsAsMentor: 6,
      },
    },
    oneStream: {
      label: 'Один завершённый поток',
      description: 'Период закрыт датой завершения; отзывов как ментору нет.',
      params: { userId: MARINA },
      data: {
        total: 1,
        byStatus: [{ status: 'completed', count: 1 }],
        since: MARCH,
        until: DECEMBER,
        people: 9,
        outcomes: [{ status: 'advanced', count: 9 }],
        streams: {
          rows: [
            {
              title: 'Основы JavaScript — весна',
              status: 'completed',
              startDate: MARCH,
              completedAt: DECEMBER,
              students: 9,
              outcomes: [{ status: 'advanced', count: 9 }],
            },
          ],
          more: 0,
        },
      },
    },
    noReviews: {
      label: 'Поток идёт, отзывов нет',
      description: 'Период без конца; строки об отзывах нет.',
      params: { userId: MARINA },
      data: {
        total: 1,
        byStatus: [{ status: 'enrollment', count: 1 }],
        since: SEPTEMBER,
        outcomes: [],
        streams: {
          rows: [
            {
              title: 'Fullstack JavaScript — осень',
              status: 'enrollment',
              startDate: SEPTEMBER,
              students: 0,
              outcomes: [],
            },
          ],
          more: 0,
        },
      },
    },
  },
});
