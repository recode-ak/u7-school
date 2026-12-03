import {
  MarkStreamTopicFinishedErDef,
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

type Def = typeof MarkStreamTopicFinishedErDef;

/**
 * Тема завершённого потока (Ф6, В5): на `stream.completed` переименовывает
 * тему с «🏁 » в начале. Ссылку берёт только из состояния потока — чужие темы
 * не трогает. Тема другого чата (`foreign`, смена группы) — привязка
 * снимается без события; прочий отказ порта — тема прежняя, реакция `ok`.
 */
export class MarkStreamTopicFinishedEr extends ReactionFromDef<
  Def,
  StreamDeps
> {
  private readonly day: SchoolDay;

  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(MarkStreamTopicFinishedErDef, deps, module);
    this.day = new SchoolDay(deps.schoolZone);
  }

  protected async react(event: ReactionEnvelopeOf<Def>, uow: UnitOfWork) {
    const { streams, topics } = this.resolve;
    const stream = await streams.findById(event.payload.streamId);
    const handle = stream?.topicHandle();
    if (stream === undefined || handle === undefined) return ok();
    const renamed = await topics.rename(handle, this.topicTitle(stream));
    if (renamed.ok) return ok();
    if (renamed.error.reason === 'foreign') {
      return this.releaseForeign(stream, uow);
    }
    // Handle в лог не пишем: в нём id группы. Записи нет — тему снимет Job по сроку.
    this.resolve.app.logger.warn(
      this.def.name,
      'Тема потока не переименована — остаётся прежней',
      { streamId: stream.uuid, reason: renamed.error.reason },
    );
    return ok();
  }

  /**
   * Тема принадлежит другому чату: привязка снимается, удаления и
   * `topicRemovedAt` нет — выпускники остаются до пересмотра.
   */
  private async releaseForeign(stream: StreamAr, uow: UnitOfWork) {
    const released = stream.releaseTopic(this.now());
    if (!released.ok) return released;
    uow.register(stream, this.resolve.streams);
    return ok();
  }

  /** Название завершённой темы: поток и его день старта из состояния. */
  private topicTitle(stream: StreamAr): string {
    const { title, startDate } = stream.view();
    return StreamTopicTitle.of(title, this.day.dayOf(startDate)).finished();
  }
}
