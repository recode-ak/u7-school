import { describe, expect, it } from 'bun:test';
import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamModuleDef } from '../contract';
import { StudentArDef, StudentView } from './student.ar';

// У человека может быть несколько живых записей — чтение отдаёт запись потока
// или список; «запись человека» без потока модулю недоступна. Проверка — код
// проекта, а не фреймворка (TST-09), и она узкая:
//  (а) смотрит только запросы — команды по `userId` возвращают `{}`
//      (`acceptGroupLeave`, `requestGroupJoin`);
//  (б) вход-`union` без `entries` разбору не виден: полей выбора потока в нём
//      нет, и такое чтение проверка может назвать нарушением;
//  (в) агрегат не спрашивает: запись другого агрегата («профиль по `userId`»)
//      тоже попадёт под критерий — такое чтение вносится в `ALLOWED` только
//      с решением в `docs/decisions.md`.

/** Исключения из проверки; добавлять только с решением в `docs/decisions.md`. */
const ALLOWED: readonly string[] = [];

/** Поля входа, по которым запись выбирается однозначно: поток, школа, сама запись. */
const SCOPING_KEYS = ['streamId', 'schoolId', 'studentId'];

type Scanned = {
  readonly name: string;
  readonly type: string;
  readonly input: unknown;
  readonly output: unknown;
};

/** Узел схемы valibot: видны только поля, нужные разбору. */
type Node = {
  readonly entries?: Record<string, unknown>;
  readonly wrapped?: unknown;
  readonly pipe?: readonly unknown[];
};

/** Находит UC, отдающие одну запись человека без выбора потока. */
class SingleRecordReadScan {
  constructor(private readonly allowed: readonly string[] = ALLOWED) {}

  /** Имена нарушителей в порядке перечисления. */
  violations(useCases: readonly Scanned[]): string[] {
    return useCases
      .filter((uc) => !this.allowed.includes(uc.name))
      .filter((uc) => this.isSingleRecordRead(uc))
      .map((uc) => uc.name);
  }

  private isSingleRecordRead(uc: Scanned): boolean {
    if (uc.type !== 'query') return false;
    const keys = this.inputKeys(uc.input);
    if (SCOPING_KEYS.some((key) => keys.includes(key))) return false;
    return this.yieldsOneRecord(uc.output);
  }

  /**
   * Выход — сама запись или объект с полем-записью; список, в том числе
   * завёрнутый в поле объекта, нарушением не считается.
   */
  private yieldsOneRecord(output: unknown): boolean {
    const node = this.base(output);
    if (node === this.base(StudentView)) return true;
    return Object.values(node.entries ?? {}).some(
      (field) => this.base(field) === this.base(StudentView),
    );
  }

  private inputKeys(input: unknown): string[] {
    return Object.keys(this.base(input).entries ?? {});
  }

  /** Схема без обёрток `optional`/`nullable` и без конвейера проверок. */
  private base(schema: unknown): Node {
    let node = schema as Node;
    while (node.wrapped !== undefined || node.pipe?.[0] !== undefined) {
      const next = (node.wrapped ?? node.pipe?.[0]) as Node;
      if (next === node) break;
      node = next;
    }
    return node;
  }
}

/** Тестовый UC: чтение одной записи с заданным входом и выходом. */
const readOf = (
  input: v.ObjectEntries,
  output: v.GenericSchema = StudentView,
) =>
  UseCaseDef.define({
    name: 'readProbe',
    label: 'Проба',
    description: 'Тестовое чтение одной записи — для проверки сканера.',
    type: 'query',
    aggregate: StudentArDef,
    callers: ['user'],
    visible: true,
    policy: allowAll,
    input: v.object(input),
    output,
    errors: [],
  });

describe('SingleRecordReadScan — критерий нарушения', () => {
  const scan = new SingleRecordReadScan([]);

  it('чтение записи по userId без потока — нарушение', () => {
    const uc = readOf({ userId: F.uuid('пользователя') });

    expect(scan.violations([uc])).toEqual(['readProbe']);
  });

  it('вход пуст, запись вызывающего берётся из caller — нарушение', () => {
    const uc = readOf({}, v.object({ student: v.optional(StudentView) }));

    expect(scan.violations([uc])).toEqual(['readProbe']);
  });

  it('тот же запрос со streamId во входе — не нарушение: запись выбирается потоком', () => {
    const uc = readOf({
      userId: F.uuid('пользователя'),
      streamId: F.uuid('потока'),
    });

    expect(scan.violations([uc])).toEqual([]);
  });

  it('тот же запрос, но выход — массив записей — не нарушение: это список', () => {
    const uc = readOf({ userId: F.uuid('пользователя') }, v.array(StudentView));

    expect(scan.violations([uc])).toEqual([]);
  });

  it('выход — объект со списком записей — не нарушение: это список', () => {
    const uc = readOf(
      { userId: F.uuid('пользователя') },
      v.object({ students: v.array(StudentView) }),
    );

    expect(scan.violations([uc])).toEqual([]);
  });

  it('белый список снимает нарушение', () => {
    const uc = readOf({ userId: F.uuid('пользователя') });

    expect(new SingleRecordReadScan(['readProbe']).violations([uc])).toEqual(
      [],
    );
  });
});

describe('StreamModuleDef — одной записи человека без потока нет', () => {
  it('ни один запрос не отдаёт «запись человека» без потока, школы или самой записи', () => {
    expect(
      new SingleRecordReadScan().violations(StreamModuleDef.useCases),
    ).toEqual([]);
  });
});
