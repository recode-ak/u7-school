import { describe, expect, test } from 'bun:test';
import { GetUserUcDef, UserErrors } from '@u7-scl/domain/user/contract';
import { ProfilePerson } from '@u7-scl/fe-app';
import { ProfileMessageSentScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  movedTo,
  OWNER,
  ProfileWorld,
  personOf,
  refuse,
  subjectContext,
  VIEWER,
} from '../profile-world.test-kit';

// Подтверждение отправки: человек видит, кому ушло сообщение. Адресат читается
// по `toUserId` из адреса — тем же чтением, что форма; единственное действие —
// карточка адресата. Тексты — снимки примеров; имя с пометкой или без —
// `PersonLabel`.

const trace = requestTrace('r-act');

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    ProfileMessageSentScreenDef.at({ toUserId: OWNER }),
    RuntimeKit.options(subjectContext(VIEWER)),
  );

describe('подтверждение отправки', () => {
  test('адресат читается один раз по toUserId; данные — человек адресата', async () => {
    const kit = new ProfileWorld().kit();

    const screen = await open(kit);

    expect(
      kit.ucs.calls
        .filter((call) => call.uc === 'getUser')
        .map((call) => call.input),
    ).toStrictEqual([{ uuid: OWNER }]);
    expect(screen.view().status).toBe('ready');
    expect(screen.view().data).toEqual({
      person: ProfilePerson.of(personOf()),
    });
  });

  test('«👤 Профиль» — переход на карточку адресата с его userId', async () => {
    const screen = await open(new ProfileWorld().kit());

    const outcome = await screen.act({ action: 'profile', revision: 1, trace });

    expect(outcome).toEqual(movedTo('profile', { userId: OWNER }));
  });

  test('адресата нет (getUser: USER_NOT_FOUND) — отказ экрана', async () => {
    const kit = new ProfileWorld().kit();
    kit.ucs.answer(
      GetUserUcDef,
      refuse(UserErrors.NOT_FOUND.make({ uuid: OWNER })),
    );

    const screen = await open(kit);

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'USER_NOT_FOUND' },
    });
  });
});
