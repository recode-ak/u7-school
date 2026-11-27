import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { StreamCardScreenDef, StreamCatalogScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import {
  StreamStatusMarks,
  type StreamStatusName,
} from '../shared/stream-status';
import type { StreamsSubject } from '../shared/streams-subject';

type Catalog = typeof StreamCatalogScreenDef;

/** Предел подписи строки каталога: значок статуса и начало названия. */
const ROW_LIMIT = 44;

/**
 * Подпись строки каталога: значок статуса и название. Название длиннее
 * предела кнопки обрезается, последний знак — «…».
 */
const rowLabel = (status: StreamStatusName, title: string): string => {
  const chars = [...`${StreamStatusMarks.mark(status)} ${title}`];
  return chars.length <= ROW_LIMIT
    ? chars.join('')
    : `${chars.slice(0, ROW_LIMIT - 1).join('')}…`;
};

/**
 * Код каталога потоков: четыре чтения по статусам (набор, идущие,
 * завершённые, архивные), порядок строк — тот же. Флаги адреса независимы;
 * переключатель виден, только если такие потоки есть и ещё не показаны;
 * «Только активные» — когда включать больше нечего. Статус строки — из ответа
 * `ListStreamsUcDef`, экран его не пересчитывает.
 */
export class StreamCatalogScreenCode extends ScreenCode<
  Catalog,
  StreamsSubject
> {
  override readonly actions: Partial<ActionSteps<Catalog, StreamsSubject>> = {
    open: {
      done: ({ input }) => StreamCardScreenDef.at({ streamId: input.streamId }),
    },
    showCompleted: {
      done: ({ params }) =>
        StreamCatalogScreenDef.at({ ...params, completed: true }),
    },
    showArchived: {
      done: ({ params }) =>
        StreamCatalogScreenDef.at({ ...params, archived: true }),
    },
    onlyActual: { done: () => StreamCatalogScreenDef.at({}) },
    mainMenu: { done: () => StreamCatalogScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Catalog, StreamsSubject>
  > = {
    showCompleted: ({ data }) =>
      data.moreCompleted ? Availability.yes() : Availability.hidden(),
    showArchived: ({ data }) =>
      data.moreArchived ? Availability.yes() : Availability.hidden(),
    onlyActual: ({ data }) =>
      data.onlyActual ? Availability.yes() : Availability.hidden(),
  };

  override async load({
    params,
    read,
  }: LoadContext<Catalog, StreamsSubject>): Promise<
    Result<DataOf<Catalog>, DomainError>
  > {
    const byStatus = (status: StreamStatusName) =>
      read(ListStreamsUcDef, { status });
    const enrollment = await byStatus('enrollment');
    if (!enrollment.ok) return enrollment;
    const active = await byStatus('active');
    if (!active.ok) return active;
    const completed = await byStatus('completed');
    if (!completed.ok) return completed;
    const archived = await byStatus('archived');
    if (!archived.ok) return archived;

    const showCompleted = params.completed === true;
    const showArchived = params.archived === true;
    const moreCompleted = completed.value.length > 0 && !showCompleted;
    const moreArchived = archived.value.length > 0 && !showArchived;
    const shown = [
      ...enrollment.value,
      ...active.value,
      ...(showCompleted ? completed.value : []),
      ...(showArchived ? archived.value : []),
    ];

    return ok({
      streams: shown.map((stream) => ({
        streamId: stream.uuid,
        label: rowLabel(stream.status, stream.title),
      })),
      legend: StreamStatusMarks.legend(),
      moreCompleted,
      moreArchived,
      onlyActual:
        (showCompleted || showArchived) && !moreCompleted && !moreArchived,
    });
  }
}
