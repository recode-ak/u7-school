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
   * Право управления считает Policy, UI его не вычисляет (гость — `false`).
   * `canX` = право И переход допустим; `isEnrolling` от права не зависит.
   * Флаги правки — право правки (`canEdit`) И допустимость по статусу:
   * архив не правится совсем, набор закрывается после старта. `startDay` —
   * день школы по `startDate`: дату карточка показывает без времени.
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
    const view = stream.view();
    return ok({
      ...view,
      startDay: this.day.dayOf(view.startDate),
      canManage,
      canActivate: canManage && stream.canActivate(),
      canComplete: canManage && stream.canComplete(),
      canArchive: canManage && stream.canArchive(),
      canEditDescription: canEdit && stream.isDescriptionEditable(),
      canEditEnrollment: canEdit && stream.isEnrollmentEditable(),
      isEnrolling: stream.isEnrolling(),
    });
  }
}
