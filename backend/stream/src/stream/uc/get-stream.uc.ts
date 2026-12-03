import {
  GetStreamUcDef,
  SchoolDay,
  type StreamAr,
  StreamErrors,
  type StreamModuleDef,
  StreamPolicy,
} from '@u7-scl/domain/stream';
import { type Caller, err, type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Loaded = { readonly stream: StreamAr };
type Input = ParsedInputOf<typeof GetStreamUcDef>;

/**
 * Субъект вызывающего: человек с вопросами ролей (`StreamUser`) или просто
 * `uuid` — системный вызов без человека. Карточку читают оба: уведомление в
 * тему зовёт её от системы (D-UI-143), и права ему не нужны — флаги `false`.
 */
type CallerSubject = StreamUser | Identified;

export class GetStreamUc extends UseCaseFromDef<
  typeof GetStreamUcDef,
  StreamDeps,
  Loaded,
  CallerSubject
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
   * Право управления считает Policy, UI его не вычисляет (гость и система —
   * `false`). `canX` = право И переход допустим; `isEnrolling` от права не
   * зависит. Флаги правки — право правки (`canEdit`) И допустимость по статусу:
   * архив не правится совсем, набор закрывается после старта. `startDay` —
   * день школы по `startDate`: дату карточка показывает без времени.
   * `topicRemovalDay` — день удаления живой темы, его называют уведомления о
   * завершении (Ф6, П-2); темы или срока нет — поля нет.
   */
  protected async execute(
    _: Input,
    { stream }: Loaded,
    __: UnitOfWork,
    caller: Caller<CallerSubject>,
  ) {
    const subject = personSubject(caller.subject());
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
    const topicRemovalDay = stream.hasLiveTopic()
      ? removalDay(this.day, stream)
      : undefined;
    return ok({
      ...view,
      startDay: this.day.dayOf(view.startDate),
      ...(topicRemovalDay === undefined ? {} : { topicRemovalDay }),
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

/**
 * Субъект с вопросами ролей: правила Policy спрашивают у него `isSchoolMentor()`
 * и родственные. У гостя и системного вызова без человека субъекта нет —
 * Policy отвечает отказом, это и есть `false` во флагах. Проверка — формы
 * субъекта, а не вида вызывающего: Policy оставляет за собой правила.
 */
function personSubject(
  subject: CallerSubject | undefined,
): StreamUser | undefined {
  return subject !== undefined && 'isSchoolMentor' in subject
    ? subject
    : undefined;
}

/** День удаления темы в зоне школы; срока в теме нет — нет и дня. */
function removalDay(day: SchoolDay, stream: StreamAr): string | undefined {
  const removeAt = stream.topicRemoveAt();
  return removeAt === undefined ? undefined : day.dayOf(removeAt);
}
