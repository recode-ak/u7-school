import type {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import type {
  GetUserStudyUcDef,
  ListStreamsUcDef,
  UserStudy,
} from '@u7-scl/domain/stream/contract';
import type { AchievementKind, ParticipationVo } from '@u7-scl/ui';
import type { AnyUseCaseDef } from 'dmg-core';
import type { ReadPort } from 'dmg-ui';

/** Источники достижений карточки: нашлось ли у человека то, что их даёт. */
export type AchievementSources = {
  /** Участвовал хотя бы в одном потоке. */
  readonly student: boolean;
  /** Ведёт или вёл хотя бы один поток. */
  readonly mentor: boolean;
  /** Автор хотя бы одного курса. */
  readonly courses: boolean;
  /** Автор хотя бы одного опубликованного модуля. */
  readonly modules: boolean;
};

/** Источники достижений по видам: студент — участия, ментор — потоки, автор — курсы и модули. */
type Reads<D extends readonly AnyUseCaseDef[]> = ReadPort<{
  readonly reads: D;
}>;

/** Порт чтения всех источников. */
export type AchievementRead = Reads<
  [
    typeof GetUserStudyUcDef,
    typeof ListStreamsUcDef,
    typeof ListCoursesUcDef,
    typeof ListModulesUcDef,
  ]
>;

/** Порт без источника студента: его знает узел по своему чтению. */
export type AchievementReadSkipStudent = Reads<
  [typeof ListStreamsUcDef, typeof ListCoursesUcDef, typeof ListModulesUcDef]
>;

/** Порт без источника ментора. */
export type AchievementReadSkipMentor = Reads<
  [typeof GetUserStudyUcDef, typeof ListCoursesUcDef, typeof ListModulesUcDef]
>;

/** Порт без источников автора. */
export type AchievementReadSkipAuthor = Reads<
  [typeof GetUserStudyUcDef, typeof ListStreamsUcDef]
>;

/** Результат сбора: достижения, их сводка и участия, если их читали. */
export type AchievementsLoaded = {
  readonly kinds: AchievementKind[];
  /** Число за каждым заработанным видом; у пропущенного `skip` вида — нет. */
  readonly participation: ParticipationVo;
  /** Участия человека; нет — чтение пропущено или отказало. */
  readonly study?: UserStudy;
};
