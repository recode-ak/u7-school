import { DeterministicId } from '../deterministic-id';

/**
 * Id настройки группы студентов: одна запись на школу — id выводится из id
 * школы (`DeterministicId`). Не класс: у него только статический член
 * (`noStaticOnlyClass`).
 */
export const GroupSetupId = {
  /** Id записи школы: та же школа — тот же id. */
  of(schoolId: string): string {
    return new DeterministicId(`group-setup:${schoolId}`).uuid();
  },
};
