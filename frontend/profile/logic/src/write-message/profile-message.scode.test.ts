import { describe, expect, test } from 'bun:test';
import { ProfileMessageScreenDef } from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  movedTo,
  OWNER,
  ProfileWorld,
  subjectContext,
  VIEWER,
} from '../profile-world.test-kit';

// Форма «Написать»: текст набирают сразу, действие `send` — основное.
// Адресата проверяет домен, форма его показывает. Гонка (адресат закрыл бота
// после открытия формы): отказ перехвачен, экран перечитывается и видит
// `blocked` — отправка отключена. Длина и пустой текст — схема домена;
// тексты — снимки примеров.

const trace = requestTrace('r-act');
const TEXT = 'Привет! Можно вопрос по заданию?';

const open = (kit: RuntimeKit) =>
  kit.runtime.open(
    ProfileMessageScreenDef.at({ toUserId: OWNER }),
    RuntimeKit.options(subjectContext(VIEWER)),
  );

type Opened = Awaited<ReturnType<typeof open>>;

const send = (screen: Opened) =>
  screen.act({ action: 'send', input: { text: TEXT }, revision: 1, trace });

const callsOf = (kit: RuntimeKit, uc: string) =>
  kit.ucs.calls.filter((call) => call.uc === uc);

const sendOf = (screen: Opened) =>
  screen.view().actions.find((action) => action.name === 'send');

describe('форма «Написать» — отправка', () => {
  test('вход UC — адресат из адреса и текст, без replyTo; итог — переход на подтверждение с адресатом', async () => {
    const kit = new ProfileWorld().kit();
    const screen = await open(kit);

    const outcome = await send(screen);

    expect(outcome).toEqual(movedTo('profileMessageSent', { toUserId: OWNER }));
    expect(callsOf(kit, 'sendMessage').map((call) => call.input)).toStrictEqual(
      [{ toUserId: OWNER, text: TEXT }],
    );
  });

  test('гонка: RECIPIENT_UNREACHABLE от UC — тот же адрес, не переход на подтверждение; перечитанная форма видит blocked', async () => {
    const world = new ProfileWorld().withUnreachableSend();
    const kit = world.kit();
    const screen = await open(kit);
    world.withPerson({ directChannel: 'blocked' });

    const outcome = await send(screen);

    expect(outcome).toEqual({ kind: 'stayed', revision: 2 });
    expect(callsOf(kit, 'getUser')).toHaveLength(2);
    expect(sendOf(screen)?.availability).toMatchObject({ kind: 'disabled' });
  });
});
