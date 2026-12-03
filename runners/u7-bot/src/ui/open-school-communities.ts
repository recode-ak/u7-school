import type { CommunitySignal } from 'dmg-ui/chat-ui';
import type { OpenSchoolCommunitiesSpec } from './open-school-communities.types';
import { RepeatSignals } from './repeat-signals';

/**
 * Приём сигналов двух сообществ школы — отклонение от D-UI-59 («один
 * исполнитель на приложение»): `Communities` выбирает манифест только по виду
 * сигнала, поэтому у группы студентов своя. Сигнал группы студентов идёт
 * своему исполнителю (с отсевом повторов ухода), остальное, в том
 * числе чужие группы, — школьному; реакции подписывает `start`.
 *
 * @see node_modules/dmg-ui/docs/decisions.md — D-UI-59, D-UI-60
 */
export class OpenSchoolCommunities {
  private readonly repeats = new RepeatSignals();
  private readonly spec: OpenSchoolCommunitiesSpec;
  private stopReactions: (() => void) | undefined;

  constructor(spec: OpenSchoolCommunitiesSpec) {
    this.spec = spec;
  }

  /**
   * Сигнал — исполнителю своей группы; повтор ухода в группе студентов
   * отсеян, повтор вступления — нет (домен идемпотентен, эхо исключения пакет
   * глушит). Бросок исполнителя — `error` узла бесед.
   */
  async receive(signal: CommunitySignal): Promise<void> {
    if (signal.community !== this.spec.studentGroup) {
      await this.spec.school.receive(signal);
      return;
    }
    if (!this.repeats.accept(signal)) return;
    await this.spec.students.receive(signal);
  }

  /** Подписывает реакции группы студентов; повторный вызов ничего не делает. */
  start(): void {
    if (this.stopReactions !== undefined) return;
    this.stopReactions = this.spec.students.start();
  }

  /** Снимает подписку; безопасно без `start` и повторно. */
  stop(): void {
    this.stopReactions?.();
    this.stopReactions = undefined;
  }
}
