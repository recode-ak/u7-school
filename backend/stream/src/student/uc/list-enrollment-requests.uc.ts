import {
  ListEnrollmentRequestsUcDef,
  type StreamAr,
  StreamErrors,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Loaded = { readonly stream: StreamAr };
type Input = ParsedInputOf<typeof ListEnrollmentRequestsUcDef>;

/** `requestedAt` — `enrolledAt` заявки: момент подачи. */
export class ListEnrollmentRequestsUc extends UseCaseFromDef<
  typeof ListEnrollmentRequestsUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListEnrollmentRequestsUcDef, deps, module);
  }

  /** Загруженное — контекст Policy `canManage`: поток. */
  protected async load({ streamId }: Input) {
    const stream = await this.resolve.streams.findById(streamId);
    if (!stream) return err(StreamErrors.NOT_FOUND.make({ streamId }));
    return ok({ stream });
  }

  protected async execute({ streamId }: Input, _: Loaded, __: UnitOfWork) {
    const students = await this.resolve.students.findByStream(streamId);
    const requests = students
      .filter((student) => student.isRequested())
      .map((student) => {
        const { uuid, userId, enrolledAt } = student.view();
        return { studentId: uuid, userId, requestedAt: enrolledAt };
      })
      .sort((a, b) => a.requestedAt - b.requestedAt);
    return ok({ requests });
  }
}
