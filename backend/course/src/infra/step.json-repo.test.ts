import { StepAr, type StepArDef, type StepState } from '@u7-scl/domain/course';
import { Aggregate } from 'dmg-core';
import { RepoContract, testUuid } from 'dmg-core/testing';
import type { StepRepo } from '../step/step.repo';
import { StepRepoFake } from '../step/step.repo.fake';
import { StepJsonRepo } from './step.json-repo';

// Репозиторий шагов (`<dbDir>/courses/steps.json`, D-36). Версии, занятый
// uuid, битая запись — контрактный набор (D-128); выборка `findByIds` —
// сценарии `queries` на настоящем и фейке. Виды шага (`text`/`code`/`file`) —
// схема `StepState` (`step.state.test.ts`), Б-20; фолбэк `updatedAt`/`version`
// — схема state (`dmg-core`), Б-9.

const MODULE = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';
const T0 = Date.UTC(2026, 6, 8, 18, 35);

const A = testUuid(1);
const B = testUuid(2);
const C = testUuid(3);
const UNKNOWN = testUuid(9);

type StepText = Extract<StepState, { kind: 'text' }>;

/** Базовые поля нового агрегата: у `StepAr` нет `create`, а набору нужен незаписанный агрегат. */
class Fresh extends Aggregate<typeof StepArDef> {
  static base(uuid: string, at: number) {
    return Fresh.newState(uuid, at);
  }
}

/** Поля шага, одинаковые у образца и у записей выборок. */
const CONTENT: Omit<StepText, 'uuid' | 'createdAt' | 'updatedAt' | 'version'> =
  {
    moduleId: MODULE,
    kind: 'text',
    description: 'Шаг',
    content: 'Текст',
    status: 'draft',
  };

const row = (uuid: string, extra: Partial<StepText> = {}): StepState => ({
  ...CONTENT,
  uuid,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

new RepoContract<StepAr, StepState, StepRepo>({
  name: 'StepJsonRepo',
  real: (path) => new StepJsonRepo(path),
  fake: () => new StepRepoFake(),
  sample: (uuid) => StepAr.restore({ ...Fresh.base(uuid, T0), ...CONTENT }),
  restore: StepAr.restore,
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
