import {
  GetStreamUcDef,
  SchoolDay,
  type StreamAr,
  StreamErrors,
  type StreamModuleDef,
  StreamPolicy,
} from '@u7-scl/domain/stream';
import { type Caller, err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Loaded = { readonly stream: StreamAr };
type Input = ParsedInputOf<typeof GetStreamUcDef>;

export class GetStreamUc extends UseCaseFromDef<
  typeof GetStreamUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  private readonly day: SchoolDay;

  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetStreamUcDef, deps, module);
    this.day = new SchoolDay(deps.schoolZone);
  }

  protected async load({ streamId }: Input) {
    const stream = await this.resolve.streams.findById(streamId);
    return stream
      ? ok({ stream })
      : err(StreamErrors.NOT_FOUND.make({ streamId }));
  }

  /**
   * Право считает Policy, UI его не вычисляет: гость и система без человека —
   * `false`. `canX` = право И переход допустим; флаги правки — право И
   * допустимость по статусу. `startDay` и `startTime` — день и время школы по
   * `startDate`, `topicRemovalDay` — для уведомлений о завершении.
   */
  protected async execute(
    _: Input,
    { stream }: Loaded,
    __: UnitOfWork,
    caller: Caller<StreamUser>,
  ) {
    const subject = caller.subject();
    const context = { stream };
    const { allowed: canManage } = StreamPolicy.rules.canManage.evaluate(
      subject,
      context,
    );
    const { allowed: canEdit } = StreamPolicy.rules.canEdit.evaluate(
      subject,
      context,
    );
    const isMentor = subject !== undefined && stream.isMentoredBy(subject.uuid);
    const view = stream.view();
    const topicRemovalDay = this.removalDay(stream);
    return ok({
      ...view,
      startDay: this.day.dayOf(view.startDate),
      startTime: this.resolve.schoolZone.formatTime(view.startDate),
      ...(topicRemovalDay === undefined ? {} : { topicRemovalDay }),
      canManage,
      canActivate: canManage && stream.canActivate(),
      canComplete: canManage && stream.canComplete(),
      canDecideRequests: isMentor,
      canReinstate: isMentor && stream.isRunning(),
      canArchive: canManage && stream.canArchive(),
      canEditDescription: canEdit && stream.isDescriptionEditable(),
      canEditEnrollment: canEdit && stream.isEnrollmentKeyEditable(),
      isEnrolling: stream.isEnrolling(),
      acceptsEntry: stream.isInProgress(),
    });
  }

  /** День удаления живой темы в зоне школы; темы или срока нет — нет и дня. */
  private removalDay(stream: StreamAr): string | undefined {
    const removeAt = stream.topicRemoveAt();
    return removeAt === undefined ? undefined : this.day.dayOf(removeAt);
  }
}
