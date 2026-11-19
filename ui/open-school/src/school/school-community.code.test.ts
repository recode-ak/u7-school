import { describe, expect, test } from 'bun:test';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import { OpenSchoolCodes } from '../open-school-codes';
import { OpenSchoolUiSetDef } from '../open-school-ui.set';
import { SchoolCommunityScreenDef } from './school-community.screen';
import { SCHOOL_FACTS } from './school-facts.test-kit';

// Код экрана «Сообщество»: ссылка на группу — из сведений школы при
// сборке, UC не вызываются; «Назад в школу» — явное действие `hub`.

const HUB_ID = 'openSchoolUi/school/schoolHub';
const trace = requestTrace('r-act');

const openCommunity = () => {
  const kit = new RuntimeKit(
    OpenSchoolCodes.of(SCHOOL_FACTS),
    OpenSchoolUiSetDef,
  );
  return {
    kit,
    open: () =>
      kit.runtime.open(SchoolCommunityScreenDef.at({}), RuntimeKit.options()),
  };
};

describe('сообщество школы — открытие', () => {
  test('ссылка на группу — из сведений школы, статус ready', async () => {
    const view = (await openCommunity().open()).view();

    expect(view.status).toBe('ready');
    expect(view.data).toEqual({
      communityUrl: SCHOOL_FACTS.communityGroup.url,
    });
  });

  test('UC при открытии не вызываются', async () => {
    const { kit, open } = openCommunity();

    await open();

    expect(kit.ucs.calls).toEqual([]);
  });
});

describe('сообщество школы — действия', () => {
  test('«Назад в школу» — moved на хаб', async () => {
    const screen = await openCommunity().open();

    const outcome = await screen.act({ action: 'hub', revision: 1, trace });

    expect(outcome).toEqual({
      kind: 'moved',
      address: { screen: HUB_ID, params: {} },
    });
  });
});
