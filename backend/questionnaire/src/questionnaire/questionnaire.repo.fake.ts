import {
  QuestionnaireAr,
  QuestionnaireArDef,
  type QuestionnaireState,
} from '@o-scl/domain/questionnaire';
import { MemoryRepo } from 'dmg-core/testing';
import type {
  QuestionnaireFilter,
  QuestionnaireIdle,
  QuestionnaireKind,
  QuestionnaireRepo,
} from './questionnaire.repo';

/**
 * Фейк порта `QuestionnaireRepo` для тестов UC и Job: запись — память базы,
 * выборки — `where` по ключам снимка и вопросы Ar (`isOpen`, `idleFor`), как
 * у `QuestionnaireJsonRepo` (сверяет `RepoContract`, D-128). Тест вправе
 * присвоить ответ полем — присваивание заменяет реализованную выборку.
 */
export class QuestionnaireRepoFake
  extends MemoryRepo<QuestionnaireAr, QuestionnaireState>
  implements QuestionnaireRepo
{
  constructor() {
    super(QuestionnaireArDef, QuestionnaireAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
  findByRespondent = async (
    userId: string,
    { status, kind, courseId }: QuestionnaireFilter = {},
  ) =>
    this.where(
      (s) =>
        s.respondentId === userId &&
        (status === undefined || s.status === status) &&
        (kind === undefined || s.kind === kind) &&
        (courseId === undefined || s.ownerInfo.courseId === courseId),
    );
  findIdle = async ({ idleMs, at, kinds }: QuestionnaireIdle) =>
    this.where((s) => kinds === undefined || kinds.includes(s.kind)).filter(
      (ar) => ar.isOpen() && ar.idleFor(at) >= idleMs,
    );
  findInProgress = async (kinds?: readonly QuestionnaireKind[]) =>
    this.where(
      (s) =>
        s.status === 'in_progress' &&
        (kinds === undefined || kinds.includes(s.kind)),
    );
}
