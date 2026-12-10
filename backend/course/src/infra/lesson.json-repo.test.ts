import {
  LessonAr,
  type LessonArDef,
  type LessonState,
} from '@u7-scl/domain/course';
import { Aggregate } from 'dmg-core';
import { RepoContract, testUuid } from 'dmg-core/testing';
import type { LessonRepo } from '../lesson/lesson.repo';
import { LessonRepoFake } from '../lesson/lesson.repo.fake';
import { LessonJsonRepo } from './lesson.json-repo';

// Репозиторий уроков (`<dbDir>/courses/lessons.json`, D-36). Версии, занятый
// uuid, битая запись — контрактный набор (D-128); выборка `findByIds` —
// сценарии `queries` на настоящем и фейке. Фолбэк `updatedAt`/`version` —
// схема state (`dmg-core`), Б-9.

const MODULE = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';
const STEP = '55555555-5555-4555-8555-555555555555';
const T0 = Date.UTC(2026, 6, 8, 18, 35);

const A = testUuid(1);
const B = testUuid(2);
const C = testUuid(3);
const UNKNOWN = testUuid(9);

/** Базовые поля нового агрегата: у `LessonAr` нет `create`, а набору нужен незаписанный агрегат. */
class Fresh extends Aggregate<typeof LessonArDef> {
  static base(uuid: string, at: number) {
    return Fresh.newState(uuid, at);
  }
}

/** поля урока, одинаковые у образца и у записей выборок. */
const CONTENT: Omit<
  LessonState,
  'uuid' | 'createdAt' | 'updatedAt' | 'version'
> = {
  moduleId: MODULE,
  title: 'Урок',
  additional: 'Доп',
  status: 'draft',
  estimatedMinutes: 30,
  stepIds: [STEP],
  mentorStepIds: [],
};

const row = (uuid: string, extra: Partial<LessonState> = {}): LessonState => ({
  ...CONTENT,
  uuid,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

new RepoContract<LessonAr, LessonState, LessonRepo>({
  name: 'LessonJsonRepo',
  real: (path) => new LessonJsonRepo(path),
  fake: () => new LessonRepoFake(),
  sample: (uuid) => LessonAr.restore({ ...Fresh.base(uuid, T0), ...CONTENT }),
  restore: LessonAr.restore,
  queries: [
    {
      name: 'findByIds',
      rows: [row(A), row(B)],
      ask: (repo) => repo.findByIds([A]),
      expect: [A],
    },
    {
      name: 'findByIds: порядок как в файле',
      rows: [row(A), row(B), row(C)],
      ask: (repo) => repo.findByIds([C, A]),
      expect: [A, C],
    },
    {
      name: 'findByIds: отсутствующие пропускаются',
      rows: [row(A)],
      ask: (repo) => repo.findByIds([UNKNOWN, A]),
      expect: [A],
    },
    {
      name: 'findByIds: повтор не дублирует',
      rows: [row(A)],
      ask: (repo) => repo.findByIds([A, A]),
      expect: [A],
    },
  ],
}).describe();
