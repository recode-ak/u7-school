import {
  PreviewStudySessionsReconstructionUcDef,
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

type Input = ParsedInputOf<typeof PreviewStudySessionsReconstructionUcDef>;
type Loaded = Record<string, never>;
type Fetched = { readonly students: readonly StudentAr[] };

/**
 * Предпросмотр миграции занятий: тот же расчёт, что у
 * `ReconstructStudySessionsUc`, без регистрации в UoW. Удаляется после
 * выкатки (долг Ф5).
 */
export class PreviewStudySessionsReconstructionUc extends UseCaseFromDef<
  typeof PreviewStudySessionsReconstructionUcDef,
  StreamDeps,
  Loaded,
  StreamUser,
  Fetched
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(PreviewStudySessionsReconstructionUcDef, deps, module);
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
    __: UnitOfWork,
  ) {
    const plan = new StudySessionsMigration(this.now()).plan(students);
    return ok(plan.report);
  }
}
