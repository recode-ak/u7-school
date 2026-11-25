import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type DataOf,
  type LoadContext,
  type ReadPort,
  ScreenCode,
} from 'dmg-ui';
import { SchoolCommunityScreenDef } from './school-community.screen';
import type { SchoolFacts } from './school-facts.types';
import { SchoolHubScreenDef } from './school-hub.screen';
import { SchoolInfoScreenDef } from './school-info.screen';
import { SchoolReviewsScreenDef } from './school-reviews.screen';

type Hub = typeof SchoolHubScreenDef;

/** Код хаба школы: сведения — из `SchoolFacts`, имена менторов — `getUsersByIds`. */
export class SchoolHubScreenCode extends ScreenCode<Hub> {
  override readonly actions: Partial<ActionSteps<Hub>> = {
    community: { done: () => SchoolCommunityScreenDef.at({}) },
    info: { done: () => SchoolInfoScreenDef.at({}) },
    reviews: { done: () => SchoolReviewsScreenDef.at({ page: 0 }) },
    streams: { done: () => SchoolHubScreenDef.exits.streams.with() },
    mainMenu: { done: () => SchoolHubScreenDef.exits.mainMenu.with() },
  };

  constructor(private readonly facts: SchoolFacts) {
    super();
  }

  override async load({
    read,
  }: LoadContext<Hub>): Promise<Result<DataOf<Hub>, DomainError>> {
    return ok({
      name: this.facts.name,
      description: this.facts.description,
      mentors: await this.mentorNames(read),
    });
  }

  /**
   * Строка менторов декоративная: отказ чтения хаб не закрывает, как и
   * пустой ответ — менторов нет. Менторов у школы нет — вызова нет.
   */
  private async mentorNames(read: ReadPort<Hub>): Promise<string[]> {
    if (this.facts.mentors.length === 0) return [];
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [...this.facts.mentors],
    });
    if (!users.ok) return [];
    return users.value.map((user) => user.name).filter((name) => name !== '');
  }
}
