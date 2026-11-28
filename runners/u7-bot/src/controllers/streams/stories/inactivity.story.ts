import {
  DropStudentUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
  MarkAbandonedUcDef,
  StreamModuleDef,
  type StreamView,
  StudentEvents,
  type StudentView,
} from '@u7-scl/domain/stream/contract';
import type { EnvelopeOf } from 'dmg-core/app';
import type { U7BotActor } from '../../../core/u7-bot-app-meta';
import { U7BotUiStory } from '../../../core/u7-bot-ui-story';
import type {
  BotSession,
  DialogResponse,
  UiEventSubscription,
} from '../../../legacy-ui';
import { eventSubscription } from '../../../legacy-ui';
import { md } from '../../../shared/markdown';
import { Routes } from '../../shared/routes';

/** Конверт DMG события ухода студента: `payload` — по схеме события. */
export type StudentAbandonedEvent = EnvelopeOf<typeof StudentEvents.abandoned>;

/** Профиль пользователя в части, нужной кику из группы потока. */
type Profile = { name: string; telegramId?: number };

/**
 * Кик из группы потока по `abandoned` — `dmg-ui` его не делает;
 * `handleCallback` принимает старые кнопки `stream:inactivity:*` из прошлых
 * сообщений. Уведомления о бездействии и уходе — `dmg-ui` (сторис
 * `manageStream`).
 */
export class InactivityStory extends U7BotUiStory {
  readonly name = 'inactivity';

  // ── Подписки на доменные события ──

  override getEventSubscriptions(): UiEventSubscription[] {
    return [
      eventSubscription(StudentEvents.abandoned, (event) =>
        this.#handleAbandonedEvent(event),
      ),
    ];
  }

  /**
   * Уход из учёбы: мягкий кик из Telegram-группы потока (FR-6) для любого
   * ухода. Поток недоступен — ничего не делаем (предупреждение в лог).
   * Тексты уведомлений здесь не отправляются: их дело — `dmg-ui`.
   */
  async #handleAbandonedEvent(event: StudentAbandonedEvent): Promise<void> {
    const { userId, streamId } = event.payload;

    const [stream, student] = await Promise.all([
      this.#resolveStream(streamId),
      this.#resolveProfile(userId),
    ]);
    if (!stream) {
      this.logger?.warn(
        this.name,
        'Уход студента не обработан: поток недоступен',
        { streamId },
      );
      return;
    }

    // FR-6: мягкое исключение из Telegram-группы потока — для всех уходов
    if (stream.telegramGroupId !== undefined && student?.telegramId) {
      await this.proactiveSender.kickFromGroup(
        stream.telegramGroupId,
        student.telegramId,
      );
    }
  }

  // ── Callback ──

  /**
   * Кнопки канала invite (FR-4 самовыход / FR-5 снятие ментором):
   * confirm-диалог → UC drop-student / mark-abandoned.
   */
  async handleCallback(
    action: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    const [cmd, id] = action.split(':');

    // Самовыход: confirm → drop-student (FR-4)
    if (cmd === 'drop-student' && id) {
      return this.confirm(
        'drop-student',
        id,
        md`Покинуть учёбу?\n\nПрогресс сохранится, но ментор больше не будет тебя сопровождать\\.`,
        {
          confirmButton: '🚪 Да, покинуть',
          cancelButton: '❌ Остаться',
          cancelCode: Routes.app.mainMenu,
        },
      );
    }
    if (cmd === 'drop-student-confirm' && id) {
      return this.#executeDrop(id, actor);
    }

    // Снятие с учёбы ментором: confirm → mark-abandoned (FR-5)
    if (cmd === 'mark-abandoned' && id) {
      const student = await this.#getStudent(id, actor);
      if (!student) {
        return this.screen(md`⚠️ Запись студента не найдена`);
      }
      const name = await this.#resolveName(student.userId);
      return this.confirm(
        'mark-abandoned',
        id,
        md`Снять студента *${name}* с учёбы за бездействие?\n\nСтудент будет исключён из группы потока и получит уведомление\\.`,
        {
          confirmButton: '⚠️ Да, снять с учёбы',
          cancelButton: '❌ Отмена',
          cancelCode: Routes.app.mainMenu,
        },
      );
    }
    if (cmd === 'mark-abandoned-confirm' && id) {
      return this.#executeMarkAbandoned(id, actor);
    }

    return this.unknownCommand(action, actor, session);
  }

  // ── Приватные методы ──

  /** Самовыход студента (FR-4): UC drop-student + прощание. */
  async #executeDrop(
    studentId: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const student = await this.#getStudent(studentId, actor);
    if (!student) {
      return this.screen(md`⚠️ Запись студента не найдена`);
    }

    const dropped = await this.dispatchUc(
      StreamModuleDef,
      DropStudentUcDef.command({ streamId: student.streamId, studentId }),
      actor,
    );
    if (!dropped.ok) return this.ucErrorNotify(dropped.error);

    return this.screen(
      md`Ты покинул учёбу\\. Жаль, что не сложилось — возвращайся, когда будешь готов\\!`,
      this.kb([[this.btn('⬅️ В меню', Routes.app.mainMenu)]]),
    );
  }

  /** Снятие ментором за бездействие (FR-5): UC mark-abandoned. */
  async #executeMarkAbandoned(
    studentId: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const student = await this.#getStudent(studentId, actor);
    if (!student) {
      return this.screen(md`⚠️ Запись студента не найдена`);
    }

    const abandoned = await this.dispatchUc(
      StreamModuleDef,
      MarkAbandonedUcDef.command({
        streamId: student.streamId,
        studentId,
        cause: 'inactivity',
      }),
      actor,
    );
    if (!abandoned.ok) return this.ucErrorNotify(abandoned.error);

    const name = await this.#resolveName(student.userId);

    return this.screen(
      md`✅ Студент *${name}* снят с учёбы за бездействие и исключён из группы потока\\.`,
    );
  }

  /** Запись студента (streamId для команды UC); недоступна — undefined. */
  async #getStudent(
    studentId: string,
    actor: U7BotActor,
  ): Promise<StudentView | undefined> {
    try {
      const res = await this.dispatchUc(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId }),
        actor,
      );
      return res.ok ? res.value.student : undefined;
    } catch {
      return undefined;
    }
  }

  /** Профиль пользователя по uuid; недоступен — undefined. */
  async #resolveProfile(userId: string): Promise<Profile | undefined> {
    try {
      return await this.findUser(userId);
    } catch {
      return undefined;
    }
  }

  /** Имя пользователя по uuid (fallback — первые 8 символов id). */
  async #resolveName(userId: string): Promise<string> {
    return (await this.#resolveProfile(userId))?.name ?? userId.slice(0, 8);
  }

  /** Поток по id (undefined, если недоступен). */
  async #resolveStream(streamId: string): Promise<StreamView | undefined> {
    try {
      const stream = await this.dispatchUcAsGuest(
        StreamModuleDef,
        GetStreamUcDef.command({ streamId }),
      );
      return stream.ok ? stream.value : undefined;
    } catch {
      return undefined;
    }
  }
}
