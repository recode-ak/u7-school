import {
  ReconstructStudySessionsUcDef,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import { StudySessionsMigration } from '../study-sessions-migration';

type Input = ParsedInputOf<typeof ReconstructStudySessionsUcDef>;
type Loaded = Record<string, never>;
type Fetched = { readonly students: readonly StudentAr[] };

/**
 * Разовая миграция занятий (Р-7): записи всех статусов восстанавливаются в
 * памяти, затем все изменённые регистрируются в UoW одним проходом. Схему
 * записи проверяет агрегат — при `restore` и после каждой мутации. Удаляется
 * после выкатки (долг Ф5).
 */
export class ReconstructStudySessionsUc extends UseCaseFromDef<
  typeof ReconstructStudySessionsUcDef,
  StreamDeps,
  Loaded,
  StreamUser,
  Fetched
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ReconstructStudySessionsUcDef, deps, module);
  }

  protected async load() {
    return ok({});
  }

  /** Записи читаются после права: чужому они не нужны. */
  protected override async fetch() {
    const students = await this.resolve.students.findAll();
    return ok({ students });
  }

  protected async execute(
    _: Input,
    { students }: Loaded & Fetched,
    uow: UnitOfWork,
  ) {
    const plan = new StudySessionsMigration(this.now()).plan(students);
    for (const student of plan.changed) {
      uow.register(student, this.resolve.students);
    }
    return ok(plan.report);
  }
}
