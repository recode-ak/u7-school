import {
  GetCampaignRecipientsUcDef,
  GetMyCampaignsUcDef,
  type MyCampaignCard,
} from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  ReviewCampaignScreenDef,
  ReviewHubScreenDef,
  ReviewInputScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';

type Screen = typeof ReviewHubScreenDef;
type Card = DataOf<Screen>['cards'][number];

/**
 * Код хаба отзывов: окна автора страницами по `PAGE_SIZE` карточек, чтения —
 * только для карточек показанной страницы. Единственный адресат кладётся в
 * карточку, из неё `open` ведёт сразу на ввод; листание — свой адрес.
 * Возврат на страницу хаба даёт путь беседы, в адрес он не входит.
 */
export class ReviewHubScreenCode extends ScreenCode<Screen> {
  /** Карточек на странице: ~400 знаков на карточку — сообщение в лимите. */
  static readonly PAGE_SIZE = 5;

  override readonly actions: Partial<ActionSteps<Screen>> = {
    open: {
      done: ({ data, input }) => {
        const card = data.cards.find(
          (item) => item.campaignId === input.campaignId,
        );
        return card?.recipientId === undefined
          ? ReviewCampaignScreenDef.at({ campaignId: input.campaignId })
          : ReviewInputScreenDef.at({
              campaignId: input.campaignId,
              recipientId: card.recipientId,
            });
      },
    },
    prev: {
      done: ({ data }) => ReviewHubScreenDef.at({ page: data.page - 1 }),
    },
    next: {
      done: ({ data }) => ReviewHubScreenDef.at({ page: data.page + 1 }),
    },
    mainMenu: { done: () => ReviewHubScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    open: ({ data }) =>
      data.cards.length > 0 ? Availability.yes() : Availability.hidden(),
    prev: ({ data }) =>
      data.page > 0 ? Availability.yes() : Availability.hidden(),
    next: ({ data }) =>
      data.page < data.pages - 1 ? Availability.yes() : Availability.hidden(),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const listed = await read(GetMyCampaignsUcDef, {});
    if (!listed.ok) return listed;
    const size = ReviewHubScreenCode.PAGE_SIZE;
    const pages = Math.max(1, Math.ceil(listed.value.length / size));
    // Номер за концом — последняя страница; фактический — в данных.
    const page = Math.min(params.page, pages - 1);
    const shown = listed.value.slice(page * size, (page + 1) * size);

    const names = await this.subjectNames(read, shown);
    if (!names.ok) return names;

    const titles = new Map<string, string>();
    const cards: Card[] = [];
    for (const [index, card] of shown.entries()) {
      let title = titles.get(card.scopeId);
      if (title === undefined) {
        const stream = await read(GetStreamUcDef, { streamId: card.scopeId });
        if (!stream.ok) return stream;
        title = stream.value.title;
        titles.set(card.scopeId, title);
      }
      let recipientId: string | undefined;
      if (card.progress.total === 1) {
        const view = await read(GetCampaignRecipientsUcDef, {
          campaignId: card.campaignId,
        });
        if (!view.ok) return view;
        recipientId = view.value.recipients[0]?.userId;
      }
      const subjectName =
        card.myRole === 'mentor' ? names.value.get(card.subjectId) : undefined;
      const no = page * size + index + 1;
      cards.push({
        campaignId: card.campaignId,
        no,
        label: `${no}. ${title}`,
        title,
        context: card.context,
        myRole: card.myRole,
        subjectOutcome: card.subjectOutcome,
        ...(subjectName === undefined ? {} : { subjectName }),
        done: card.progress.done,
        total: card.progress.total,
        daysLeft: card.daysLeft,
        reviewed:
          card.progress.total > 0 && card.progress.done === card.progress.total,
        ...(recipientId === undefined ? {} : { recipientId }),
      });
    }
    return ok({ page, pages, cards });
  }

  /** Имена субъектов менторских карточек страницы — одним запросом. */
  private async subjectNames(
    read: LoadContext<Screen>['read'],
    shown: readonly MyCampaignCard[],
  ): Promise<Result<Map<string, string>, DomainError>> {
    const userIds = [
      ...new Set(
        shown
          .filter((card) => card.myRole === 'mentor')
          .map((card) => card.subjectId),
      ),
    ];
    const names = new Map<string, string>();
    if (userIds.length === 0) return ok(names);
    const users = await read(GetUsersByIdsUcDef, { userIds });
    if (!users.ok) return users;
    for (const user of users.value) names.set(user.uuid, user.name);
    return ok(names);
  }
}
