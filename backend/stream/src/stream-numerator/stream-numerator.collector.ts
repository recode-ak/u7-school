import { StreamNumeratorAr } from '@u7-scl/domain/stream';
import type { Timestamp } from 'dmg-core';
import type { StreamDeps } from '../stream.module';
import { StreamNumeratorId } from './stream-numerator-id';

/** Что нужно источнику из резолвера модуля. */
export type StreamNumeratorDeps = Pick<
  StreamDeps,
  'schoolId' | 'streamNumerators'
>;

/**
 * Источник записи нумератора потоков школы (Ф7а, В1): она нужна двум UC —
 * созданию потока (выдать номер) и вопросу «какой номер следующий». Находит
 * запись школы, а пока её нет — заводит пустой нумератор в памяти, не
 * сохраняя: id выводится из id школы, запись создаст та операция, что выдаёт
 * номер.
 */
export class StreamNumeratorCollector {
  constructor(private readonly deps: StreamNumeratorDeps) {}

  /** Запись нумератора школы на момент `at`; новая запись в хранилище не попадает. */
  async load(at: Timestamp): Promise<StreamNumeratorAr> {
    const uuid = StreamNumeratorId.of(this.deps.schoolId);
    const stored = await this.deps.streamNumerators.findById(uuid);
    if (stored !== undefined) return stored;
    const created = StreamNumeratorAr.create({ uuid }, at);
    // `errors` агрегата пусты: отказать созданию нечем — ветка дефекта типов
    if (!created.ok) throw new Error(`Нумератор ${uuid}: создание отказало`);
    return created.value;
  }
}
