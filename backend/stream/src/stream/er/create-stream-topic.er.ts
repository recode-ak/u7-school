import {
  CreateStreamTopicErDef,
  SchoolDay,
  type StreamAr,
  type StreamModuleDef,
  StreamTopicTitle,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  type ReactionEnvelopeOf,
  ReactionFromDef,
  type UnitOfWork,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Def = typeof CreateStreamTopicErDef;

/**
 * Тема нового потока (Ф6, В5): на `stream.created` порт создаёт тему, ссылка
 * пишется в поток. Название — `StreamTopicTitle` по названию потока и дню
 * старта в зоне школы (П-3); нужна ли тема, решает `StreamAr.wantsTopic` —
 * повтор факта и завершённый к доставке поток порт не зовут. Сбой порта —
 * поток без темы (Р-12): реакция `ok` с предупреждением, записи нет.
 */
export class CreateStreamTopicEr extends ReactionFromDef<Def, StreamDeps> {
  private readonly day: SchoolDay;

  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(CreateStreamTopicErDef, deps, module);
    this.day = new SchoolDay(deps.schoolZone);
  }

  protected async react(event: ReactionEnvelopeOf<Def>, uow: UnitOfWork) {
    const { streams, topics } = this.resolve;
    const stream = await streams.findById(event.payload.streamId);
    if (stream === undefined || !stream.wantsTopic()) return ok();
    const created = await topics.create(this.topicTitle(stream));
    if (!created.ok) {
      // Причина и ссылка на поток: handle темы в лог не пишем — в нём id группы.
      this.resolve.app.logger.warn(
        this.def.name,
        'Тема потока не создана — поток остаётся без темы',
        { streamId: stream.uuid, reason: created.error.reason },
      );
      return ok();
    }
    const attached = stream.attachTopic(created.value, this.now());
    if (!attached.ok) return attached;
    uow.register(stream, streams);
    return ok();
  }

  /** Название темы: поток и его день старта — данные состояния, не решение. */
  private topicTitle(stream: StreamAr): string {
    const { title, startDate } = stream.view();
    return StreamTopicTitle.of(title, this.day.dayOf(startDate)).text();
  }
}
