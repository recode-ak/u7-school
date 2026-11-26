import { describe, expect, test } from 'bun:test';
import { SchoolCommunityScreenDef } from '@u7-scl/ui';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { SCHOOL_FACTS } from '../school-facts.test-kit';
import { SchoolTestSet } from '../school-test-set.test-kit';

// Код экрана «Сообщество»: ссылка на группу — из сведений школы при
// сборке, UC не вызываются; возврат в хаб — автокнопка «Назад» беседы
// (D-UI-108), своего действия у экрана нет.

const openCommunity = () => {
  const kit = new RuntimeKit(SchoolTestSet.codes(SCHOOL_FACTS));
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
