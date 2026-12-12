import { GROUP_INVITE_TEXTS, StudyHubScreenDef } from '@o-scl/ui';

/**
 * Строки «кнопка — что за ней» уведомлений о записи и возврате в поток:
 * группа — только при ссылке, учёба — всегда. Подписи — из Def.
 */
export class EnrolledButtonsText {
  private constructor() {}

  static lines(hasInvite: boolean, study: string): string {
    const group = `${GROUP_INVITE_TEXTS.button} — группа студентов школы: заявку бот одобрит сам.`;
    const hub = `${StudyHubScreenDef.label} — ${study}.`;
    return hasInvite ? `${group}\n${hub}` : hub;
  }
}
