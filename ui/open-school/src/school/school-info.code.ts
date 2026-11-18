import { type DomainError, ok, type Result } from 'dmg-core';
import { type ActionSteps, type DataOf, ScreenCode } from 'dmg-ui';
import type { SchoolFacts } from './school-facts.types';
import { SchoolHubScreenDef } from './school-hub.screen';
import type { SchoolInfoScreenDef } from './school-info.screen';

type Info = typeof SchoolInfoScreenDef;

/** Код сведений о школе: данные — из `SchoolFacts`, UC не читает. */
export class SchoolInfoScreenCode extends ScreenCode<Info> {
  override readonly actions: Partial<ActionSteps<Info>> = {
    hub: { done: () => SchoolHubScreenDef.at({}) },
  };

  constructor(private readonly facts: SchoolFacts) {
    super();
  }

  override async load(): Promise<Result<DataOf<Info>, DomainError>> {
    const { name, description, address, contacts } = this.facts;
    return ok({
      name,
      description,
      address,
      phone: contacts.phone,
      ...(contacts.site === undefined ? {} : { site: contacts.site }),
    });
  }
}
