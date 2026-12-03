import type { StreamNumeratorAr } from '@u7-scl/domain/stream';
import type { Repository } from 'dmg-core/app';

/**
 * Порт репозитория нумератора потоков: принимает и возвращает Ar (API-03).
 * Запись одна на школу — ищется по id, выведенному из id школы.
 */
export type StreamNumeratorRepo = Repository<StreamNumeratorAr> & {
  /** Нумератор школы по UUID; `undefined` — номер ещё ни разу не выдавали. */
  findById(uuid: string): Promise<StreamNumeratorAr | undefined>;
};
