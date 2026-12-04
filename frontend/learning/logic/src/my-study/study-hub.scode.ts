import type { StudyHubScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import { type DataOf, ScreenCode } from 'dmg-ui';

type StudyHub = typeof StudyHubScreenDef;

/** Код хаба учёбы: ничего не читает и действий не имеет (заготовка Ф1). */
export class StudyHubScreenCode extends ScreenCode<StudyHub> {
  override async load(): Promise<Result<DataOf<StudyHub>, DomainError>> {
    return ok({});
  }
}
