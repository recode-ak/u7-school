import { describe, expect, test } from 'bun:test';
import { SchoolInfoScreenDef } from '@u7-scl/ui';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { SCHOOL_FACTS } from '../school-facts.test-kit';
import type { SchoolFacts } from '../school-facts.types';
import { SchoolTestSet } from '../school-test-set.test-kit';

// Код сведений о школе: данные — из сведений при сборке, UC не
// вызываются; сайта нет — поля нет; возврат в хаб — автокнопка «Назад»
// беседы (D-UI-108), своего действия у экрана нет.

const SITE = 'https://u7.school';

const openInfo = (facts: SchoolFacts = SCHOOL_FACTS) => {
  const kit = new RuntimeKit(SchoolTestSet.codes(facts));
  return {
    kit,
    open: () =>
      kit.runtime.open(SchoolInfoScreenDef.at({}), RuntimeKit.options()),
  };
};

describe('сведения о школе — открытие', () => {
  test('сайт есть — имя, описание, адрес, телефон и сайт из сведений, статус ready', async () => {
    const facts = {
      ...SCHOOL_FACTS,
      contacts: { phone: SCHOOL_FACTS.contacts.phone, site: SITE },
    };
    const view = (await openInfo(facts).open()).view();

    expect(view.status).toBe('ready');
    expect(view.data).toEqual({
      name: SCHOOL_FACTS.name,
      description: SCHOOL_FACTS.description,
      address: SCHOOL_FACTS.address,
      phone: SCHOOL_FACTS.contacts.phone,
      site: SITE,
    });
  });

  test('сайта нет — поля site в данных нет', async () => {
    const view = (await openInfo().open()).view();

    expect(view.status).toBe('ready');
    expect(view.data).toStrictEqual({
      name: SCHOOL_FACTS.name,
      description: SCHOOL_FACTS.description,
      address: SCHOOL_FACTS.address,
      phone: SCHOOL_FACTS.contacts.phone,
    });
  });

  test('UC при открытии не вызываются', async () => {
    const { kit, open } = openInfo();

    await open();

    expect(kit.ucs.calls).toEqual([]);
  });
});
