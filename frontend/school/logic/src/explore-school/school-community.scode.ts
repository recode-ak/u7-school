import type { SchoolCommunityScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import { type DataOf, ScreenCode } from 'dmg-ui';
import type { SchoolFacts } from '../school-facts.types';

type Community = typeof SchoolCommunityScreenDef;

/** Код сообщества школы: ссылка — из `SchoolFacts`, UC не читает. */
export class SchoolCommunityScreenCode extends ScreenCode<Community> {
  constructor(private readonly facts: SchoolFacts) {
    super();
  }

  override async load(): Promise<Result<DataOf<Community>, DomainError>> {
    return ok({ communityUrl: this.facts.communityGroup.url });
  }
}
