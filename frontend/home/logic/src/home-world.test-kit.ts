import { ListOwnStudentsUcDef } from '@u7-scl/domain/stream/contract';
import { ListMyTasksUcDef } from '@u7-scl/domain/task/contract';
import { type DomainError, ErrorDef, err, ok } from 'dmg-core';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { HomeTestSet } from './home-test-set.test-kit';

// Мир тестов кода главного меню: чтения — `listOwnStudents` (есть ли у
// человека записи студента) и `listMyTasks` (сколько дел ждут его решения;
// задачи меню не читает — только число). Кто смотрит, определяет субъект
// контекста: доступность «Менторинга» читается с него, а не из мира.
// Содержимое записей меню не читает — нужно только их число, поэтому запись
// мира — минимум, которого хватает ответу. Имена вымышленные.

/** Человек мира: ментор школы и админ — признаки субъекта, а не данные мира. */
export type PersonSeed = {
  readonly name?: string;
  readonly nameSource?: 'default' | 'given';
  readonly mentor?: boolean;
  readonly admin?: boolean;
};

/** Имя человека мира по умолчанию — как в примерах экрана. */
export const PERSON_NAME = 'Алия';

/**
 * Поддельный субъект канала: то, что экран читает у человека (`isSchoolMentor`,
 * `isAdmin`, `isNameDefault`, `view().name`); настоящий `UserAr` — боевой путь
 * мировых тестов. Сид `nameSource: 'default'` — временное имя.
 */
export const personOf = (seed: PersonSeed = {}) => ({
  isSchoolMentor: () => seed.mentor === true,
  isAdmin: () => seed.admin === true,
  isNameDefault: () => seed.nameSource === 'default',
  view: () => ({ name: seed.name ?? PERSON_NAME }),
});

/** Контекст рендера с субъектом; `undefined` — нет человека. */
export const subjectContext = (
  subject: ReturnType<typeof personOf> | undefined,
) => ({
  subject,
});

/** Отказ UC на проводе. */
export const refuse = (error: DomainError) => err(ErrorDef.serialize(error));

/** Мир меню: есть ли у человека записи студента и сколько дел ждут его решения. */
export class HomeWorld {
  private records = 0;
  private tasks = 0;

  /** У человека `count` записей студента (по умолчанию одна). */
  withStudy(count = 1): this {
    this.records = count;
    return this;
  }

  /** Решения человека ждут `count` дел. */
  withTasks(count: number): this {
    this.tasks = count;
    return this;
  }

  /** Набор меню с кодом и мир, отвечающий на чтения записей и дел. */
  kit(): RuntimeKit {
    const kit = new RuntimeKit(HomeTestSet.codes());
    kit.ucs.answer(ListOwnStudentsUcDef, () =>
      ok(Array.from({ length: this.records }, () => ({ student: {} }))),
    );
    kit.ucs.answer(ListMyTasksUcDef, () => ok({ total: this.tasks, page: 0 }));
    return kit;
  }
}
