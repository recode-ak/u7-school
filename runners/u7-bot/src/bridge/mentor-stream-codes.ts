import * as v from 'valibot';
import { STREAM_CODES } from './bridge.codes';

/** Id из кода прошлого сообщения — недоверенная строка: без uuid код не переводится. */
const UuidSchema = v.pipe(v.string(), v.uuid());

/**
 * Перевод кодов прошлых менторских карточек (`view-stream-mentor:*`,
 * `activate-stream:*`) в код карточки потока: действие на карточке беседы
 * есть, подтверждение — там же, поэтому запуск, завершение и архив код не
 * исполняет. Ничего не перевёл — `undefined`: прежнее поведение контроллера.
 * @see runners/u7-bot/src/bridge/mentor-stream-codes.test.ts
 */
/** Действия менторской карточки, которые ведут на её карточку беседы. */
const CARD_ACTIONS: ReadonlySet<string> = new Set([
  'view',
  'students',
  'complete',
  'complete-confirm',
  'archive',
  'archive-confirm',
]);

export class MentorStreamCodes {
  private constructor(private readonly segments: readonly string[]) {}

  /**
   * Код карточки, программы или деталей по коду без имени контроллера (так
   * его отдаёт uiApp); id не uuid или код чужого вида — `undefined`.
   */
  static of(data: string): string | undefined {
    return new MentorStreamCodes(data.split(':')).resolve();
  }

  private resolve(): string | undefined {
    const [story, action, id, ...rest] = this.segments;
    if (id === undefined || rest.length > 0 || !v.is(UuidSchema, id)) {
      return undefined;
    }
    if (story === 'view-stream-mentor') {
      if (action === 'program') return STREAM_CODES.program(id);
      if (action === 'details') return STREAM_CODES.details(id);
      return CARD_ACTIONS.has(action ?? '') ? STREAM_CODES.card(id) : undefined;
    }
    if (story === 'activate-stream' && action === 'activate') {
      return STREAM_CODES.card(id);
    }
    return undefined;
  }
}
