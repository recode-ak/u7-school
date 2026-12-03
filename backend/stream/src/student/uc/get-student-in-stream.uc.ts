import {
  GetStudentInStreamUcDef,
  OwnStudentDqs,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Caller, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof GetStudentInStreamUcDef>;

/**
 * Своя запись вызывающего в потоке: для карточки (`canChooseNext`) и экрана
 * «Что дальше?». Запись выбирает `OwnStudentDqs` — та же, что у команды выбора;
 * записи нет — пустой ответ, не ошибка.
 */
export class GetStudentInStreamUc extends UseCaseFromDef<
  typeof GetStudentInStreamUcDef,
  StreamDeps,
  undefined,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetStudentInStreamUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute(
    { streamId }: Input,
    _: undefined,
    __: UnitOfWork,
    caller: Caller<StreamUser>,
  ) {
    const students = await this.resolve.students.findByUser(
      this.subject(caller).uuid,
    );
    const student = new OwnStudentDqs(students).inStream(streamId);
    if (student === undefined) return ok({});
    return ok({ student: student.view() });
  }
}
