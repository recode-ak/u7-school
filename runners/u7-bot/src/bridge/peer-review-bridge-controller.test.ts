import { describe, expect, mock, test } from 'bun:test';
import {
  GetMyCampaignsUcDef,
  PeerReviewModuleDef,
} from '@u7-scl/domain/peer-review/contract';
import {
  OpenSchoolUiSetDef,
  ReviewCampaignScreenDef,
  ReviewHubScreenDef,
  ScopeReviewsScreenDef,
} from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import type { Handoff } from './bridge.types';
import { Handoffs } from './handoffs';
import { PeerReviewBridgeController } from './peer-review-bridge-controller';

// Мост-контроллер `peer-review`: кнопка «💬 Отзывы» меню только при живых
// кампаниях, любой код `peer-review:*` ведёт на якорь `peer-review:bridge:<цель>`
// с целью, на якоре — передача «в беседу» с адресом экрана. Id из кода —
// недоверенная строка: в адрес он попадает только по схеме экрана-цели, чужая
// и истёкшая кампания неотличимы от несуществующей (хаб). Сквозные переходы —
// tests/e2e/peer-review-bridge.e2e.test.ts.

const PEER = '1001';
/** Живая кампания человека. */
const OWN = 'c1a11111-1111-4111-8111-111111111111';
/** Кампания, которой нет среди живых кампаний человека: чужая, истёкшая или выдуманная. */
const FOREIGN = 'c9a99999-9999-4999-8999-999999999999';
const RECIPIENT = '33333333-3333-4333-8333-333333333333';
const STREAM = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1';
const ANCHOR_PREFIX = 'peer-review:bridge:';
const REFUSAL_CODE = 'PEER_REVIEW_CAMPAIGNS_FORBIDDEN';

const codec = new AddressCodec(OpenSchoolUiSetDef);
const HUB = codec.encode(ReviewHubScreenDef.at({ page: 0 }));
const campaignAddress = (campaignId: string) =>
  codec.encode(ReviewCampaignScreenDef.at({ campaignId }));
const scopeAddress = (streamId: string) =>
  codec.encode(ScopeReviewsScreenDef.at({ streamId, page: 0 }));

const actor = userActor({
  uuid: '77777777-7777-4777-8777-777777777777',
  name: 'Марина',
  telegramId: Number(PEER),
  roles: ['GUEST'],
});

/** Карточка живой кампании в ответе `getMyCampaigns`: мосту нужен только `campaignId`. */
const card = (campaignId: string) => ({
  campaignId,
  context: 'stream_fate',
  scopeId: STREAM,
  subjectId: actor.user.uuid,
  myRole: 'subject',
  subjectOutcome: 'completed_passed',
  expiresAt: Date.UTC(2026, 8, 26),
  daysLeft: 5,
  progress: { done: 0, total: 3 },
});

/** Ответ `getMyCampaigns`: список живых кампаний или отказ UC. */
type Campaigns = readonly string[] | 'refused';

/** Мост-контроллер над подставным `appApi.dispatch`: так его инициализирует uiApp. */
const make = (campaigns: Campaigns, handoffs = new Handoffs()) => {
  const dispatch = mock(async (_module: unknown, _command: unknown) =>
    campaigns === 'refused'
      ? {
          ok: false as const,
          error: { code: REFUSAL_CODE, kind: 'forbidden' },
        }
      : ok(campaigns.map(card)),
  );
  const controller: U7BotController = new PeerReviewBridgeController(handoffs);
  controller.init({
    appApi: { dispatch },
    callers: { resolve: async () => actor },
  } as never);
  return { controller, dispatch, handoffs };
};

/**
 * Нажатие кода прежней кнопки (без префикса контроллера — так его отдаёт
 * uiApp): ответ-делегат на якорь, затем сам якорь — и передача собеседника.
 */
const press = async (data: string, campaigns: Campaigns = [OWN]) => {
  const { controller, handoffs } = make(campaigns);
  const first = await controller.handleCallback(data, actor, {});
  const path = first.delegate?.path ?? '';
  const anchor = await controller.handleCallback(
    path.slice('peer-review:'.length),
    actor,
    {},
  );
  return { path, anchor, handoff: handoffs.take(PEER) };
};

const toAddress = (address: AddressJson): Handoff => ({
  to: 'openSchool',
  address,
});

describe('PeerReviewBridgeController: кнопка меню', () => {
  test('есть живые кампании — одна кнопка «💬 Отзывы» с прежними action, priority и description', async () => {
    const { controller } = make([OWN]);

    const buttons = await controller.menuButtons(actor);

    expect(buttons).toEqual([
      {
        kind: 'callback',
        text: '💬 Отзывы',
        action: 'peer-review:my-reviews:hub',
        priority: 25,
        description: '💬 Отзывы — расскажи об учёбе участникам потока',
      },
    ]);
  });

  test('живых кампаний нет — кнопки нет', async () => {
    const { controller } = make([]);

    expect(await controller.menuButtons(actor)).toEqual([]);
  });

  test('отказ getMyCampaigns — бросок с кодом ошибки: меню скроет кнопку и запишет warn', async () => {
    const { controller } = make('refused');

    await expect(controller.menuButtons(actor)).rejects.toThrow(REFUSAL_CODE);
  });

  test('проверка — один вызов getMyCampaigns модуля peer-review от актора со входом {}', async () => {
    const { controller, dispatch } = make([OWN]);

    await controller.menuButtons(actor);

    expect(dispatch).toHaveBeenCalledTimes(1);
    const [module, command, caller] = dispatch.mock.calls[0] as unknown as [
      unknown,
      unknown,
      { subject(): { uuid: string } },
    ];
    expect(module).toBe(PeerReviewModuleDef);
    expect(command).toEqual(GetMyCampaignsUcDef.command({}));
    expect(caller.subject().uuid).toBe(actor.user.uuid);
  });
});

describe('PeerReviewBridgeController: коды прежних кнопок', () => {
  const TARGETS: ReadonlyArray<readonly [string, string, AddressJson]> = [
    ['хаб', 'my-reviews:hub', HUB],
    ['страница хаба — номер не переносится', 'my-reviews:hub-page:3', HUB],
    ['своя живая кампания', `campaign:list:${OWN}`, campaignAddress(OWN)],
    [
      'своя живая кампания, страница списка адресатов',
      `campaign:list:${OWN}:p2`,
      campaignAddress(OWN),
    ],
    ['отзывы потока', `scope-reviews:view:${STREAM}`, scopeAddress(STREAM)],
    [
      'отзывы потока, страница — номер не переносится',
      `scope-reviews:view:${STREAM}:3`,
      scopeAddress(STREAM),
    ],
    [
      'сегменты после цели игнорируются',
      `scope-reviews:view:${STREAM}:3:лишнее:ещё`,
      scopeAddress(STREAM),
    ],
    ['отзывы мне — хаб', 'reviews-for-me:view', HUB],
    ['отзывы мне, страница — хаб', 'reviews-for-me:view:2', HUB],
    [
      'открытие адресата прежней кампании — хаб',
      `campaign:open:${OWN}:${RECIPIENT}`,
      HUB,
    ],
    ['справка прежней кампании — хаб', `campaign:how:${OWN}`, HUB],
    ['прочее действие кампании — хаб', 'campaign:что-то', HUB],
    ['неизвестная история — хаб', 'ничего:не:значит', HUB],
    ['код чужого контроллера — хаб', 'school:hub:open', HUB],
    ['пустой код — хаб', '', HUB],
  ];

  for (const [title, data, address] of TARGETS) {
    test(`${title}: код делегируется на якорь, на якоре — передача на экран-цель`, async () => {
      const { path, anchor, handoff } = await press(data);

      expect(path.startsWith(ANCHOR_PREFIX)).toBe(true);
      expect(anchor).toEqual({});
      expect(handoff).toEqual(toAddress(address));
    });
  }

  test('кампания не из живых кампаний человека (чужая, истёкшая, выдуманная, живых нет вовсе) — хаб', async () => {
    const foreign = await press(`campaign:list:${FOREIGN}`, [OWN]);
    const noLive = await press(`campaign:list:${OWN}`, []);

    expect(foreign.handoff).toEqual(toAddress(HUB));
    expect(noLive.handoff).toEqual(toAddress(HUB));
  });

  test('отказ getMyCampaigns при проверке кампании — хаб, без броска', async () => {
    const { handoff } = await press(`campaign:list:${OWN}`, 'refused');

    expect(handoff).toEqual(toAddress(HUB));
  });

  test('кампания проверяется getMyCampaigns от актора со входом {}', async () => {
    const { controller, dispatch } = make([OWN]);
    const first = await controller.handleCallback(
      `campaign:list:${OWN}`,
      actor,
      {},
    );
    await controller.handleCallback(
      (first.delegate?.path ?? '').slice('peer-review:'.length),
      actor,
      {},
    );

    const commands = dispatch.mock.calls.map(([, command]) => command);
    expect(commands).toContainEqual(GetMyCampaignsUcDef.command({}));
    for (const [module, , caller] of dispatch.mock.calls as unknown as [
      unknown,
      unknown,
      { subject(): { uuid: string } },
    ][]) {
      expect(module).toBe(PeerReviewModuleDef);
      expect(caller.subject().uuid).toBe(actor.user.uuid);
    }
  });

  test('id не uuid и пустой id — хаб, без броска', async () => {
    const codes = [
      'campaign:list:не-uuid',
      'campaign:list:',
      'campaign:list:не-uuid:p2',
      'scope-reviews:view:не-uuid',
      'scope-reviews:view:',
      `scope-reviews:view:${STREAM}x`,
    ];

    const handoffs = [];
    for (const data of codes) handoffs.push((await press(data)).handoff);

    expect(handoffs).toEqual(codes.map(() => toAddress(HUB)));
  });

  test('якорь с неизвестной целью — хаб: чужой контроллер или сторис подставить нельзя', async () => {
    const handoffs = new Handoffs();
    const { controller } = make([OWN], handoffs);

    const response = await controller.handleCallback(
      'bridge:school:hub:open',
      actor,
      {},
    );

    expect(response).toEqual({});
    expect(handoffs.take(PEER)).toEqual(toAddress(HUB));
  });

  test('прямой якорь с чужой кампанией или id не по схеме — хаб: защита не зависит от разбора первого шага', async () => {
    for (const anchor of [
      `bridge:campaign:${FOREIGN}`,
      'bridge:scope:не-uuid',
      'bridge:campaign:не-uuid',
    ]) {
      const handoffs = new Handoffs();
      const { controller } = make([OWN], handoffs);

      expect(await controller.handleCallback(anchor, actor, {})).toEqual({});

      expect(handoffs.take(PEER)).toEqual(toAddress(HUB));
    }
  });
});
