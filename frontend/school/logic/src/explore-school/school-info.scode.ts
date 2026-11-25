import type { SchoolInfoScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import { type DataOf, ScreenCode } from 'dmg-ui';
import type { SchoolFacts } from '../school-facts.types';

type Info = typeof SchoolInfoScreenDef;

/** Код сведений о школе: данные — из `SchoolFacts`, UC не читает. */
export class SchoolInfoScreenCode extends ScreenCode<Info> {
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
