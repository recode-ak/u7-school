import {
  CourseAr,
  type CourseArDef,
  type CourseState,
} from '@u7-scl/domain/course';
import { Aggregate } from 'dmg-core';
import { RepoContract, testUuid } from 'dmg-core/testing';
import type { CourseRepo } from '../course/course.repo';
import { CourseRepoFake } from '../course/course.repo.fake';
import { CourseJsonRepo } from './course.json-repo';

// Репозиторий курсов (`<dbDir>/courses/courses.json`, D-36, D-64). Версии,
// занятый uuid, битая запись — контрактный набор (D-128); выборки — сценарии
// `queries`: `findByIds` на настоящем и фейке, `findAll(filter)` — на
// настоящем (сортировка и `limit` — не `where`). Строгий формат записи и
// инварианты программы — `course.state.test.ts` (Б-20).

const AUTHOR = '660e8400-e29b-41d4-a716-446655440004';
const OTHER_AUTHOR = '880e8400-e29b-41d4-a716-446655440009';
const M1 = '11111111-1111-4111-8111-111111111111';
const M2 = '22222222-2222-4222-8222-222222222222';
const T0 = Date.UTC(2026, 6, 8, 18, 35);

const A = testUuid(1);
const B = testUuid(2);
const C = testUuid(3);
const UNKNOWN = testUuid(9);

const at = (day: number) => Date.UTC(2026, 6, day, 10);

/** Базовые поля нового агрегата: у `CourseAr` нет `create`, а набору нужен незаписанный агрегат. */
class Fresh extends Aggregate<typeof CourseArDef> {
  static base(uuid: string, at: number) {
    return Fresh.newState(uuid, at);
  }
}

/** Поля курса, одинаковые у образца и у записей выборок. */
const CONTENT: Omit<
  CourseState,
  'uuid' | 'createdAt' | 'updatedAt' | 'version'
> = {
  title: 'Курс',
  description: 'Описание',
  authorId: AUTHOR,
  moduleIds: [M1, M2],
  phases: [{ title: 'Основы', track: 'tech', fromModuleId: M1 }],
  status: 'draft',
};

const row = (uuid: string, extra: Partial<CourseState> = {}): CourseState => ({
  ...CONTENT,
  uuid,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

/** Записи выборок `findAll`: заголовки, статусы, авторы и даты различимы. */
const listing: CourseState[] = [
  row(A, {
    title: 'Beta JS',
    status: 'published',
    createdAt: at(2),
    updatedAt: at(2),
  }),
  row(B, {
    title: 'alpha python',
    status: 'draft',
    authorId: OTHER_AUTHOR,
    createdAt: at(3),
    updatedAt: at(3),
  }),
  row(C, {
    title: 'Gamma',
    status: 'published',
    createdAt: at(1),
    updatedAt: at(1),
  }),
];

new RepoContract<CourseAr, CourseState, CourseRepo>({
  name: 'CourseJsonRepo',
  real: (path) => new CourseJsonRepo(path),
  fake: () => new CourseRepoFake(),
  sample: (uuid) => CourseAr.restore({ ...Fresh.base(uuid, T0), ...CONTENT }),
  restore: CourseAr.restore,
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
      name: 'findByIds: неизвестные отбрасываются',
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
    {
      name: 'findAll',
      rows: listing,
      ask: (repo) => repo.findAll(),
      expect: [A, B, C],
      on: 'real',
    },
    {
      name: 'findAll: status',
      rows: listing,
      ask: (repo) => repo.findAll({ status: 'published' }),
      expect: [A, C],
      on: 'real',
    },
    {
      name: 'findAll: status draft',
      rows: listing,
      ask: (repo) => repo.findAll({ status: 'draft' }),
      expect: [B],
      on: 'real',
    },
    {
      name: 'findAll: status без записей',
      rows: listing,
      ask: (repo) => repo.findAll({ status: 'archived' }),
      expect: [],
      on: 'real',
    },
    {
      name: 'findAll: authorId',
      rows: listing,
      ask: (repo) => repo.findAll({ authorId: OTHER_AUTHOR }),
      expect: [B],
      on: 'real',
    },
    {
      name: 'findAll: title — подстрока без учёта регистра',
      rows: listing,
      ask: (repo) => repo.findAll({ title: 'JS' }),
      expect: [A],
      on: 'real',
    },
    {
      name: 'findAll: title — запрос в верхнем регистре',
      rows: listing,
      ask: (repo) => repo.findAll({ title: 'ALPHA' }),
      expect: [B],
      on: 'real',
    },
    {
      name: 'findAll: title без совпадений',
      rows: listing,
      ask: (repo) => repo.findAll({ title: 'нет такого' }),
      expect: [],
      on: 'real',
    },
    {
      name: 'findAll: условия по «и»',
      rows: listing,
      ask: (repo) => repo.findAll({ status: 'published', title: 'gamma' }),
      expect: [C],
      on: 'real',
    },
    {
      name: 'findAll: условия по «и» — автор и статус',
      rows: listing,
      ask: (repo) => repo.findAll({ authorId: AUTHOR, status: 'published' }),
      expect: [A, C],
      on: 'real',
    },
    {
      name: 'findAll: sort title:asc',
      rows: listing,
      ask: (repo) => repo.findAll({ sort: 'title:asc' }),
      expect: [A, C, B],
      on: 'real',
    },
    {
      name: 'findAll: sort title:desc',
      rows: listing,
      ask: (repo) => repo.findAll({ sort: 'title:desc' }),
      expect: [B, C, A],
      on: 'real',
    },
    {
      name: 'findAll: sort createdAt:asc',
      rows: listing,
      ask: (repo) => repo.findAll({ sort: 'createdAt:asc' }),
      expect: [C, A, B],
      on: 'real',
    },
    {
      name: 'findAll: sort createdAt:desc',
      rows: listing,
      ask: (repo) => repo.findAll({ sort: 'createdAt:desc' }),
      expect: [B, A, C],
      on: 'real',
    },
    {
      name: 'findAll: sort createdAt:down — направление не asc',
      rows: listing,
      ask: (repo) => repo.findAll({ sort: 'createdAt:down' }),
      expect: [B, A, C],
      on: 'real',
    },
    {
      name: 'findAll: sort createdAt без направления',
      rows: listing,
      ask: (repo) => repo.findAll({ sort: 'createdAt' }),
      expect: [B, A, C],
      on: 'real',
    },
    {
      name: 'findAll: limit — срез после сортировки',
      rows: listing,
      ask: (repo) => repo.findAll({ sort: 'createdAt:asc', limit: 2 }),
      expect: [C, A],
      on: 'real',
    },
    {
      name: 'findAll: limit',
      rows: listing,
      ask: (repo) => repo.findAll({ limit: 1 }),
      expect: [A],
      on: 'real',
    },
    {
      name: 'findAll: limit 0',
      rows: listing,
      ask: (repo) => repo.findAll({ limit: 0 }),
      expect: [],
      on: 'real',
    },
    {
      name: 'findAll: limit после фильтра',
      rows: listing,
      ask: (repo) => repo.findAll({ status: 'published', limit: 1 }),
      expect: [A],
      on: 'real',
    },
  ],
}).describe();
