import type {
  CampaignAuthorRole,
  StudentOutcome,
} from '@u7-scl/domain/peer-review/contract';
import type { TextBuilder } from 'dmg-ui/chat-ui';

/** Роль адресата для текстов: ментор потока или студент. */
export type ProfileRecipientRole = 'mentor' | 'student';

/** Данные подсказки ввода: кто о ком пишет и чем закончилась учёба субъекта. */
export type AskPromptInput = {
  readonly myRole: CampaignAuthorRole;
  readonly recipientRole: ProfileRecipientRole;
  readonly name: string;
  readonly subjectOutcome: StudentOutcome;
};

/**
 * Профиль кампании: тексты и подписи, зависящие от вида кампании. Экраны
 * берут у профиля только их; методы дописывают в переданный построитель.
 */
export interface CampaignProfile {
  /** Заголовок кампании (жирный): вид и название скоупа. */
  listHeader(text: TextBuilder, title: string): TextBuilder;
  /** Заголовок ввода (жирный) — ориентир экрана. */
  askHeader(text: TextBuilder, title: string): TextBuilder;
  /** Роль адресата в подписи строки — взгляд автора. */
  recipientLabel(
    role: ProfileRecipientRole,
    myRole: CampaignAuthorRole,
  ): string;
  /** Заголовок мини-карточки хаба. */
  hubCardTitle(title: string): string;
  /** Подпись строки хаба, автор — субъект окна. */
  hubSubjectLabel(no: number, title: string): string;
  /** Подпись строки хаба, автор — ментор; имени нет — запасное слово. */
  hubMentorLabel(no: number, subjectName: string | undefined): string;
  /** Текст мини-карточки хаба по паре «роль — исход». */
  hubCardText(
    myRole: CampaignAuthorRole,
    subjectOutcome: StudentOutcome,
    subjectName: string | undefined,
  ): string;
  /** Вводный текст кампании по паре «роль — исход»: кому и зачем полезен отзыв. */
  listIntro(
    text: TextBuilder,
    myRole: CampaignAuthorRole,
    subjectOutcome: StudentOutcome,
    subjectName: string | undefined,
  ): TextBuilder;
  /** Подсказка ввода по направлению «кто о ком» и исходу. */
  askPrompt(text: TextBuilder, input: AskPromptInput): TextBuilder;
  /** Приглашение субъекту окна: заголовок и текст по исходу — строка уведомления. */
  subjectInvite(title: string, outcome: StudentOutcome): string;
  /** Приглашение ментору по судьбе подопечного; имени нет — запасное слово. */
  mentorInvite(
    title: string,
    outcome: StudentOutcome,
    name: string | undefined,
  ): string;
}
