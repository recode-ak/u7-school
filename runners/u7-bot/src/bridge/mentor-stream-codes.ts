import * as v from 'valibot';
import { STREAM_BRIDGE_ANCHOR } from './bridge.codes';

/** Id из кода прошлого сообщения — недоверенная строка: без uuid код не переводится. */
const UuidSchema = v.pipe(v.string(), v.uuid());

/** Действия менторской карточки, которые ведут на её карточку беседы. */
const CARD_ACTIONS: ReadonlySet<string> = new Set([
  'view',
  'complete',
  'complete-confirm',
  'archive',
  'archive-confirm',
]);

/**
 * Перевод кодов прошлых менторских карточек (`view-stream-mentor:*`,
 * `activate-stream:*`) в путь беседы: карточка потока, программа, детали —
 * якорь моста `stream`, студенты — экран монитора `mentor`; кнопка «➕ Создать
 * поток» старого подменю (`create-stream:start`) — якорь выбора модуля мастера. Действие на
 * карточке беседы есть, подтверждение — там же, поэтому запуск, завершение и
 * архив код не исполняет. Ничего не перевёл — `undefined`: прежнее поведение
 * контроллера.
 * @see runners/u7-bot/src/bridge/mentor-stream-codes.test.ts
 */
export class MentorStreamCodes {
  private constructor(private readonly segments: readonly string[]) {}

  /**
   * Путь беседы по коду без имени контроллера (так его отдаёт uiApp); id не
   * uuid или код чужого вида — `undefined`.
   */
  static of(data: string): string | undefined {
    return new MentorStreamCodes(data.split(':')).resolve();
  }

  private resolve(): string | undefined {
    const [story, action, id, ...rest] = this.segments;
    if (story === 'create-stream' && action === 'start' && id === undefined) {
      return STREAM_BRIDGE_ANCHOR.to('create');
    }
    if (id === undefined || !v.is(UuidSchema, id)) return undefined;
    if (story === 'view-stream-mentor' && action === 'prog') {
      return STREAM_BRIDGE_ANCHOR.program(id);
    }
    if (rest.length > 0) return undefined;
    if (story === 'view-stream-mentor') {
      if (action === 'program') return STREAM_BRIDGE_ANCHOR.program(id);
      if (action === 'details') return STREAM_BRIDGE_ANCHOR.details(id);
      if (action === 'students') return `mentor:monitor:students:${id}`;
      if (action === 'student-detail') return `mentor:monitor:detail:${id}`;
      return CARD_ACTIONS.has(action ?? '')
        ? STREAM_BRIDGE_ANCHOR.card(id)
        : undefined;
    }
    if (story === 'activate-stream' && action === 'activate') {
      return STREAM_BRIDGE_ANCHOR.card(id);
    }
    return undefined;
  }
}
