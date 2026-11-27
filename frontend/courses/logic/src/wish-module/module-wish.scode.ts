import { GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { ListUserWishesUcDef } from '@u7-scl/domain/wish/contract';
import { ModuleWishScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { TargetWish } from '../shared/target-wish';
import type { CoursesSubject } from '../shared/target-wish.types';

type Wish = typeof ModuleWishScreenDef;

/**
 * Код желания модуля: состояние — по активному желанию субъекта на модуль.
 * Действия пишут и перечитывают тот же экран; гонки «желание уже есть» и
 * «желания уже нет» перехвачены — экран покажет актуальное состояние.
 * Отказ любого чтения закрывает экран: без модуля и состояния он бессмыслен.
 */
export class ModuleWishScreenCode extends ScreenCode<Wish, CoursesSubject> {
  override readonly actions: Partial<ActionSteps<Wish, CoursesSubject>> = {
    want: {
      command: ({ params }) => ({ moduleId: params.moduleId }),
      done: ({ params }) => ModuleWishScreenDef.at(params),
      caught: ({ params }) => ModuleWishScreenDef.at(params),
    },
    cancel: {
      command: ({ params }) => ({ kind: 'module', moduleId: params.moduleId }),
      done: ({ params }) => ModuleWishScreenDef.at(params),
      caught: ({ params }) => ModuleWishScreenDef.at(params),
    },
    mainMenu: { done: () => ModuleWishScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Wish, CoursesSubject>
  > = {
    want: TargetWish.want,
    cancel: TargetWish.cancel,
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Wish, CoursesSubject>): Promise<
    Result<DataOf<Wish>, DomainError>
  > {
    if (context.subject === undefined) {
      throw new Error('moduleWish без субъекта');
    }
    const target = await read(GetModuleUcDef, { moduleId: params.moduleId });
    if (!target.ok) return target;
    const wishes = await read(ListUserWishesUcDef, {});
    if (!wishes.ok) return wishes;
    return ok({
      title: target.value.title,
      ...TargetWish.of(wishes.value, context.subject.uuid, {
        kind: 'module',
        moduleId: params.moduleId,
      }),
    });
  }
}
