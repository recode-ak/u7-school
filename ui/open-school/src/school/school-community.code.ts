import { type DomainError, ok, type Result } from 'dmg-core';
import { type ActionSteps, type DataOf, ScreenCode } from 'dmg-ui';
import type { SchoolCommunityScreenDef } from './school-community.screen';
import type { SchoolFacts } from './school-facts.types';
import { SchoolHubScreenDef } from './school-hub.screen';

type Community = typeof SchoolCommunityScreenDef;

/** Код сообщества школы: ссылка — из `SchoolFacts`, UC не читает. */
export class SchoolCommunityScreenCode extends ScreenCode<Community> {
  override readonly actions: Partial<ActionSteps<Community>> = {
    hub: { done: () => SchoolHubScreenDef.at({}) },
  };

  constructor(private readonly facts: SchoolFacts) {
    super();
  }

  override async load(): Promise<Result<DataOf<Community>, DomainError>> {
    return ok({ communityUrl: this.facts.communityGroup.url });
  }
}
