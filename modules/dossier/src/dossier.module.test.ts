import { describe, expect, it } from 'bun:test';
import { ModuleFacades } from 'dmg-core/app';
import { testAppContext } from 'dmg-core/testing';
import { createDossierModule } from './dossier.module';

describe('createDossierModule', () => {
  const { app } = testAppContext();
  const module = createDossierModule({ app, facades: new ModuleFacades([]) });

  it('состав: UC, ER и Job нет', () => {
    expect(module.def.useCases).toEqual([]);
    expect(module.def.reactions).toEqual([]);
    expect(module.def.jobs).toEqual([]);
  });
});
