import { describe, expect, test } from 'bun:test';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { OpenSchoolCodes } from '../open-school-codes';
import { OpenSchoolUiSetDef } from '../open-school-ui.set';
import { SCHOOL_FACTS } from './school-facts.test-kit';
import type { SchoolFacts } from './school-facts.types';
import { SchoolInfoScreenDef } from './school-info.screen';

// Код сведений о школе: данные — из сведений при сборке, UC не
// вызываются; сайта нет — поля нет; «Назад в школу» — явное действие `hub`.

const HUB_ID = 'openSchoolUi/school/schoolHub';
const SITE = 'https://u7.school';
const trace = requestTrace('r-act');

const openInfo = (facts: SchoolFacts = SCHOOL_FACTS) => {
  const kit = new RuntimeKit(OpenSchoolCodes.of(facts), OpenSchoolUiSetDef);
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

describe('сведения о школе — действия', () => {
  test('«Назад в школу» — moved на хаб', async () => {
    const info = await openInfo().open();

    const outcome = await info.act({ action: 'hub', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: HUB_ID, params: {} },
    });
  });
});
