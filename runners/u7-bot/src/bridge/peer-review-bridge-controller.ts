import { getGlobalLogger } from '@u7-scl/assembly';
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
import { AddressCodec, type AddressJson } from 'dmg-ui';
import * as v from 'valibot';
import { dispatchModuleUc } from '../core/dispatch-uc';
import type { U7BotActor } from '../core/u7-bot-app-meta';
import { U7BotController } from '../core/u7-bot-controller';
import type { U7BotUiStory } from '../core/u7-bot-ui-story';
import type { MenuButton } from '../core/u7-menu';
import type { DialogResponse } from '../legacy-ui';
import {
  PEER_REVIEW_BRIDGE,
  PEER_REVIEW_BRIDGE_MENU_BUTTON,
} from './bridge.const';
import type { Handoffs } from './handoffs';

/**
 * Контроллер `peer-review` старого механизма на время моста: кнопка меню —
 * только при живых кампаниях; любой код `peer-review:*` ведёт на якорь
 * `peer-review:bridge:<цель>`, на якоре — передача «в беседу» с адресом
 * экрана (хаб, своя живая кампания, отзывы потока). Сторис нет. Id из кода —
 * недоверенная строка: в адрес он попадает только по схеме экрана-цели, а
 * кампания — только из живых кампаний актора.
 * @see runners/u7-bot/src/bridge/peer-review-bridge-controller.test.ts
 */
export class PeerReviewBridgeController extends U7BotController {
  readonly name = PEER_REVIEW_BRIDGE.controller;

  protected override readonly stories: U7BotUiStory[] = [];

  private readonly codec = new AddressCodec(OpenSchoolUiSetDef);

  constructor(private readonly handoffs: Handoffs) {
    super();
  }

  /** Кнопка — при живых кампаниях; отказ UC — бросок (меню скроет кнопку и запишет `warn`). */
  override async menuButtons(actor: U7BotActor): Promise<MenuButton[]> {
    const live = await this.liveCampaigns(actor);
    if (!live.ok) throw new Error(live.code);
    return live.ids.length === 0 ? [] : [PEER_REVIEW_BRIDGE_MENU_BUTTON];
  }

  override async handleCallback(
    data: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const anchor = `${PEER_REVIEW_BRIDGE.story}:`;
    if (!data.startsWith(anchor)) {
      return {
        delegate: {
          path: `${PEER_REVIEW_BRIDGE.controller}:${anchor}${PeerReviewBridgeController.goal(data)}`,
        },
      };
    }
    this.handoffs.toOpenSchool(
      String(actor.user.view().telegramId),
      await this.address(data.slice(anchor.length), actor),
    );
    return {};
  }

  /**
   * Цель прежнего кода: `campaign:<id>` для `campaign:list:<id>[…]`,
   * `scope:<id>` для `scope-reviews:view:<id>[…]`, иначе `hub`. Id — только
   * по схеме экрана-цели; номер страницы и прочий хвост не переносятся.
   */
  private static goal(data: string): string {
    const [story, action, id] = data.split(':');
    if (story === 'campaign' && action === 'list') {
      return PeerReviewBridgeController.validCampaign(id)
        ? `campaign:${id}`
        : 'hub';
    }
    if (story === 'scope-reviews' && action === 'view') {
      return PeerReviewBridgeController.validStream(id) ? `scope:${id}` : 'hub';
    }
    return 'hub';
  }

  private static validCampaign(id: string | undefined): id is string {
    return v.is(ReviewCampaignScreenDef.params, { campaignId: id });
  }

  private static validStream(id: string | undefined): id is string {
    return v.is(ScopeReviewsScreenDef.params, { streamId: id, page: 0 });
  }

  /** Адрес экрана цели; id не по схеме, чужая кампания или цель неизвестна — хаб. */
  private async address(goal: string, actor: U7BotActor): Promise<AddressJson> {
    const [kind, id] = goal.split(':');
    if (kind === 'scope' && PeerReviewBridgeController.validStream(id)) {
      return this.codec.encode(
        ScopeReviewsScreenDef.at({ streamId: id, page: 0 }),
      );
    }
    if (kind === 'campaign' && PeerReviewBridgeController.validCampaign(id)) {
      const live = await this.liveCampaigns(actor);
      if (live.ok && live.ids.includes(id)) {
        return this.codec.encode(
          ReviewCampaignScreenDef.at({ campaignId: id }),
        );
      }
      if (!live.ok) {
        getGlobalLogger()?.warn(
          'peer-review-bridge',
          'проверка кампании по коду: отказ UC, открыт хаб',
          { code: live.code },
        );
      }
    }
    return this.codec.encode(ReviewHubScreenDef.at({ page: 0 }));
  }

  /** Живые кампании актора: id или код отказа UC. */
  private async liveCampaigns(
    actor: U7BotActor,
  ): Promise<
    { ok: true; ids: readonly string[] } | { ok: false; code: string }
  > {
    const res = await dispatchModuleUc(
      PeerReviewModuleDef,
      GetMyCampaignsUcDef.command({}),
      {
        resolve: this.resolve,
        caller: actor,
        telegramId: actor.user.view().telegramId,
        warn: (message, meta) =>
          getGlobalLogger()?.warn('peer-review-bridge', message, meta),
      },
    );
    if (!res.ok) return { ok: false, code: res.error.code };
    return { ok: true, ids: res.value.map((card) => card.campaignId) };
  }
}
