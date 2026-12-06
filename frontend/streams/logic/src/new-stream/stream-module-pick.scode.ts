import { ListModulesUcDef } from '@u7-scl/domain/course/contract';
import {
  MentorStreamsScreenDef,
  StreamCreateScreenDef,
  StreamModulePickScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';

type Pick = typeof StreamModulePickScreenDef;

/** Причина отключённой строки: опубликованных модулей нет. */
const NO_MODULES =
  'Опубликованных модулей нет — сначала создай модуль в конструкторе курсов';

/**
 * Код выбора модуля: опубликованные модули строками в порядке ответа
 * `ListModulesUcDef`. Список пуст — «Выбрать модуль» отключена с причиной,
 * «Обновить список» перечитывает модули тем же адресом.
 *
 * @see ./stream-module-pick.scode.test.ts
 */
export class StreamModulePickScreenCode extends ScreenCode<
  Pick,
  StreamsSubject
> {
  override readonly actions: Partial<ActionSteps<Pick, StreamsSubject>> = {
    pick: {
      done: ({ input }) =>
        StreamCreateScreenDef.at({ moduleId: input.moduleId }),
    },
    refresh: { done: () => StreamModulePickScreenDef.at({}) },
    myStreams: { done: () => MentorStreamsScreenDef.at({}) },
  };

  override readonly availability: Partial<
    AvailabilityFns<Pick, StreamsSubject>
  > = {
    pick: ({ data }) =>
      data.modules.length === 0
        ? Availability.disabled(NO_MODULES)
        : Availability.yes(),
  };

  override async load({
    read,
  }: LoadContext<Pick, StreamsSubject>): Promise<
    Result<DataOf<Pick>, DomainError>
  > {
    const modules = await read(ListModulesUcDef, { status: 'published' });
    if (!modules.ok) return modules;
    return ok({
      modules: modules.value.map((module) => ({
        moduleId: module.uuid,
        label: module.title,
      })),
    });
  }
}
