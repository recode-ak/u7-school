import {
  OwnStudentDqs,
  SetNextPreferenceUcDef,
  type StreamModuleDef,
  type StudentAr,
  StudentErrors,
} from '@u7-scl/domain/stream';
import { type Caller, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

/** Загруженное — своя запись в потоке: по ней правило выбора и запись. */
type Loaded = { readonly student: StudentAr };

type Input = ParsedInputOf<typeof SetNextPreferenceUcDef>;

/**
 * Выбор «что дальше»: запись находится по субъекту и потоку (`OwnStudentDqs`) —
 * id записи во входе нет, чужую не назвать. Можно ли выбрать это значение,
 * решает `StudentAr.choosePreference`; здесь — поиск, вызов домена и запись
 * через UoW.
 */
export class SetNextPreferenceUc extends UseCaseFromDef<
  typeof SetNextPreferenceUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(SetNextPreferenceUcDef, deps, module);
  }

  protected async load({ streamId }: Input, caller: Caller<StreamUser>) {
    const students = await this.resolve.students.findByUser(
      this.subject(caller).uuid,
    );
    const student = new OwnStudentDqs(students).inStream(streamId);
    if (student === undefined) return StudentErrors.NOT_FOUND.err();
    return ok({ student });
  }

  protected async execute(
    { preference }: Input,
    { student }: Loaded,
    uow: UnitOfWork,
  ) {
    const chosen = student.choosePreference(preference, this.now());
    if (!chosen.ok) return chosen;
    if (chosen.value === 'unchanged') return ok({ changed: false });
    uow.register(student, this.resolve.students);
    return ok({ changed: true });
  }
}
