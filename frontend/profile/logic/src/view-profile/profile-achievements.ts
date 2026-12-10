import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import {
  ACHIEVEMENT_KINDS,
  type AchievementKind,
  type ParticipationVo,
} from '@u7-scl/ui';
import type {
  AchievementRead,
  AchievementReadSkipAuthor,
  AchievementReadSkipMentor,
  AchievementReadSkipStudent,
  AchievementSources,
  AchievementsLoaded,
} from './profile-achievements.types';

/**
 * Достижения человека: единственное место, где читаются источники (карточка
 * и окна) и решается, каким чтением какой вид заработан и сколько за ним
 * участий. Порядок — набор `ACHIEVEMENT_KINDS`, а не порядок нахождения;
 * автором делают курсы или модули. Отказ чтения — вида нет, а не отказ узла.
 * Новый вид — строка в `EARNED`.
 *
 * @see ./profile-achievements.test.ts
 */
export class ProfileAchievements {
  private static readonly EARNED: Readonly<
    Record<AchievementKind, (sources: AchievementSources) => boolean>
  > = {
    student: (sources) => sources.student,
    mentor: (sources) => sources.mentor,
    author: (sources) => sources.courses || sources.modules,
  };

  private constructor() {}

  /** Заработанные виды в порядке набора. */
  static of(sources: AchievementSources): AchievementKind[] {
    return ACHIEVEMENT_KINDS.filter((kind) =>
      ProfileAchievements.EARNED[kind](sources),
    );
  }

  /**
   * Читает источники параллельно. `skip` — вид, который узел знает по своему
   * основному чтению: его источники не читаются (дважды одно и то же не
   * читаем), вида в ответе нет, а порт требует только читаемые источники.
   */
  static load(
    read: AchievementReadSkipStudent,
    userId: string,
    skip: 'student',
  ): Promise<AchievementsLoaded>;
  static load(
    read: AchievementReadSkipMentor,
    userId: string,
    skip: 'mentor',
  ): Promise<AchievementsLoaded>;
  static load(
    read: AchievementReadSkipAuthor,
    userId: string,
    skip: 'author',
  ): Promise<AchievementsLoaded>;
  static load(
    read: AchievementRead,
    userId: string,
    skip?: AchievementKind,
  ): Promise<AchievementsLoaded>;
  static async load(
    narrow:
      | AchievementRead
      | AchievementReadSkipStudent
      | AchievementReadSkipMentor
      | AchievementReadSkipAuthor,
    userId: string,
    skip?: AchievementKind,
  ): Promise<AchievementsLoaded> {
    // Перегрузки выше требуют порт с источниками, которые не пропущены `skip`;
    // пропущенные ниже не вызываются.
    const read = narrow as AchievementRead;
    const [study, mentored, courses, modules] = await Promise.all([
      skip === 'student' ? undefined : read(GetUserStudyUcDef, { userId }),
      skip === 'mentor'
        ? undefined
        : read(ListStreamsUcDef, { mentorId: userId }),
      skip === 'author'
        ? undefined
        : read(ListCoursesUcDef, { authorId: userId }),
      skip === 'author'
        ? undefined
        : read(ListModulesUcDef, { authorId: userId, status: 'published' }),
    ]);
    const counts = {
      student: study?.ok === true ? study.value.streams.length : 0,
      mentor: mentored?.ok === true ? mentored.value.length : 0,
      courses: courses?.ok === true ? courses.value.length : 0,
      modules: modules?.ok === true ? modules.value.length : 0,
    };
    const kinds = ProfileAchievements.of({
      student: counts.student > 0,
      mentor: counts.mentor > 0,
      courses: counts.courses > 0,
      modules: counts.modules > 0,
    });
    const participation = ProfileAchievements.participationOf(kinds, counts);
    return study?.ok === true
      ? { kinds, participation, study: study.value }
      : { kinds, participation };
  }

  /** Сводка участия: число за каждым заработанным видом, незаработанного нет. */
  private static participationOf(
    kinds: readonly AchievementKind[],
    counts: {
      readonly student: number;
      readonly mentor: number;
      readonly courses: number;
      readonly modules: number;
    },
  ): ParticipationVo {
    return {
      ...(kinds.includes('student') ? { student: counts.student } : {}),
      ...(kinds.includes('mentor') ? { mentor: counts.mentor } : {}),
      ...(kinds.includes('author')
        ? { author: { courses: counts.courses, modules: counts.modules } }
        : {}),
    };
  }
}
