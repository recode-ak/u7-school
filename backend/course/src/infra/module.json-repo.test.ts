import {
  ModuleAr,
  type ModuleArDef,
  type ModuleState,
} from '@u7-scl/domain/course';
import { Aggregate } from 'dmg-core';
import { RepoContract, testUuid } from 'dmg-core/testing';
import type { ModuleRepo } from '../module/module.repo';
import { ModuleRepoFake } from '../module/module.repo.fake';
import { ModuleJsonRepo } from './module.json-repo';

// Репозиторий модулей (`<dbDir>/courses/modules.json`, D-36). Версии, занятый
// uuid, битая запись — контрактный набор (D-128); выборки — сценарии
// `queries` на настоящем (`findAll` с сортировкой и `limit` — не `where`).
// Фолбэк `updatedAt`/`version` — схема state (`dmg-core`), Б-9.

const AUTHOR = '660e8400-e29b-41d4-a716-446655440004';
const OTHER_AUTHOR = '880e8400-e29b-41d4-a716-446655440009';
const LESSON = '33333333-3333-4333-8333-333333333333';
const T0 = Date.UTC(2026, 6, 8, 18, 35);

const A = testUuid(1);
const B = testUuid(2);
const C = testUuid(3);
const PROJECT = testUuid(8);

const at = (day: number) => Date.UTC(2026, 6, day, 10);

/** Базовые поля нового агрегата: у `ModuleAr` нет `create`, а набору нужен незаписанный агрегат. */
class Fresh extends Aggregate<typeof ModuleArDef> {
  static base(uuid: string, at: number) {
    return Fresh.newState(uuid, at);
  }
}

/** Поля модуля, одинаковые у образца и у записей выборок. */
const CONTENT: Omit<
  ModuleState,
  'uuid' | 'createdAt' | 'updatedAt' | 'version'
> = {
  title: 'Модуль',
  description: 'Описание',
  authorId: AUTHOR,
  tags: ['js'],
  status: 'draft',
  projects: [
    {
      uuid: PROJECT,
      title: 'Проект',
      status: 'published',
      lessonIds: [LESSON],
    },
  ],
};

const row = (uuid: string, extra: Partial<ModuleState> = {}): ModuleState => ({
  ...CONTENT,
  uuid,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

/** Записи выборок `findAll`: заголовки, статусы, авторы, теги и даты различимы. */
const listing: ModuleState[] = [
  row(A, {
    title: 'Beta JS',
    status: 'published',
    tags: ['js', 'web'],
    createdAt: at(2),
    updatedAt: at(2),
  }),
  row(B, {
    title: 'alpha python',
    status: 'draft',
    authorId: OTHER_AUTHOR,
    tags: ['python'],
    createdAt: at(3),
    updatedAt: at(3),
  }),
  row(C, {
    title: 'Gamma',
    status: 'published',
    tags: undefined,
    createdAt: at(1),
    updatedAt: at(1),
  }),
];

new RepoContract<ModuleAr, ModuleState, ModuleRepo>({
  name: 'ModuleJsonRepo',
  real: (path) => new ModuleJsonRepo(path),
  fake: () => new ModuleRepoFake(),
  sample: (uuid) => ModuleAr.restore({ ...Fresh.base(uuid, T0), ...CONTENT }),
  restore: ModuleAr.restore,
  queries: [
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
      name: 'findAll: tags — пересечение',
      rows: listing,
      ask: (repo) => repo.findAll({ tags: ['web', 'python'] }),
      expect: [A, B],
      on: 'real',
    },
    {
      name: 'findAll: tags — модуль без тегов не проходит',
      rows: listing,
      ask: (repo) => repo.findAll({ tags: ['js'] }),
      expect: [A],
      on: 'real',
    },
    {
      name: 'findAll: tags — пустой массив без фильтра',
      rows: listing,
      ask: (repo) => repo.findAll({ tags: [] }),
      expect: [A, B, C],
      on: 'real',
    },
    {
      name: 'findAll: tags без совпадений',
      rows: listing,
      ask: (repo) => repo.findAll({ tags: ['rust'] }),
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
