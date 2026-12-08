import { describe, expect, it } from 'bun:test';
import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamModuleDef } from '../contract';
import { StudentArDef, StudentView } from './student.ar';

// ФР-4 (multi-enrollment): у человека может быть несколько живых записей, поэтому
// в модуле нет запроса, отдающего «его запись» без указания потока. Проверка —
// код проекта, а не фреймворка (TST-09), и она узкая:
//  (а) смотрит только запросы — команды по `userId` возвращают `{}`
//      (`acceptGroupLeave`, `requestGroupJoin`);
//  (б) список, завёрнутый в объект (`{ students: […] }`), считает единственной
//      записью: у `StudentView` есть поля-массивы (`steps`, `outcome.signs`),
//      поэтому «есть поле-массив» признаком списка быть не может;
//  (в) UC без `userId` во входе, но с субъектом из `caller` (как
//      `getStudentInStream`), не видит — такому нужен `streamId` или `studentId`,
//      а чтение «всех» (`listOwnStudents`) возвращает массив.
// Привязка к агрегату `student` нужна, чтобы будущее «профиль пользователя по
// `userId`» из другого агрегата не считалось нарушением.

/** Исключения из проверки; добавлять только с решением в `docs/decisions.md`. */
const ALLOWED: readonly string[] = [];

/** Поля входа, по которым запись выбирается однозначно: поток, школа, сама запись. */
const SCOPING_KEYS = ['streamId', 'schoolId', 'studentId'];

type Scanned = {
  readonly name: string;
  readonly type: string;
  readonly aggregate: unknown;
  readonly input: unknown;
  readonly output: unknown;
};

/** Узел схемы valibot: видны только поля, нужные разбору. */
type Node = {
  readonly type?: string;
  readonly entries?: Record<string, unknown>;
  readonly wrapped?: unknown;
  readonly pipe?: readonly unknown[];
};

/** Находит UC агрегата `student`, отдающие по `userId` одну запись. */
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
    if (uc.type !== 'query' || uc.aggregate !== StudentArDef) return false;
    const keys = this.inputKeys(uc.input);
    return (
      keys.includes('userId') &&
      !SCOPING_KEYS.some((key) => keys.includes(key)) &&
      this.base(uc.output).type !== 'array'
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

/** Тестовый UC агрегата `student`: чтение по `userId` с заданным выходом. */
const readOf = (
  input: v.ObjectEntries,
  output: v.GenericSchema = StudentView,
) =>
  UseCaseDef.define({
    name: 'readProbe',
    label: 'Проба',
    description: 'Тестовое чтение для проверки ФР-4.',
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

  it('чтение записи студента по userId без потока — нарушение', () => {
    const uc = readOf({ userId: F.uuid('пользователя') });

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

  it('белый список снимает нарушение', () => {
    const uc = readOf({ userId: F.uuid('пользователя') });

    expect(new SingleRecordReadScan(['readProbe']).violations([uc])).toEqual(
      [],
    );
  });
});

describe('StreamModuleDef — единственной записи человека нет (ФР-4)', () => {
  it('ни один запрос агрегата student не отдаёт «запись пользователя» по userId без потока', () => {
    expect(
      new SingleRecordReadScan().violations(StreamModuleDef.useCases),
    ).toEqual([]);
  });
});
