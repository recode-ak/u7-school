import {
  GetReviewOccasionsUcDef,
  GetUserReviewStatsUcDef,
  ListMyReviewsUcDef,
  ListReviewsAboutUcDef,
} from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { PageWindow, Visible } from '@u7-scl/fe-app';
import { ProfileReviewsScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  type ParamsOf,
  ScreenCode,
} from 'dmg-ui';
import type { ProfileSubject } from '../profile-subject.types';
import { ProfileReviewCard } from './profile-review-card';

type Screen = typeof ProfileReviewsScreenDef;
type Data = DataOf<Screen>;
type Params = ParamsOf<Screen>;

/**
 * Код экрана «Отзывы»: свои отзывы (адрес без `userId` или со своим) —
 * `listMyReviews`, чужие — `listReviewsAbout`; список новые сверху, как его
 * отдаёт домен. Показан один отзыв: номер больше последнего — последний.
 * Повод, поток и имена читаются только для показанного отзыва; число потоков
 * (`getUserReviewStats`) и поток (`getStream`) декоративны, остальные чтения —
 * отказ экрана. Листание — на тот же экран, чужому — с тем же `userId`.
 *
 * @see ./profile-reviews.scode.test.ts
 */
export class ProfileReviewsScreenCode extends ScreenCode<
  Screen,
  ProfileSubject
> {
  override readonly actions: Partial<ActionSteps<Screen, ProfileSubject>> = {
    prev: {
      done: ({ params, data }) =>
        ProfileReviewsScreenDef.at(
          ProfileReviewsScreenCode.addressOf(params, data, data.index - 1),
        ),
    },
    next: {
      done: ({ params, data }) =>
        ProfileReviewsScreenDef.at(
          ProfileReviewsScreenCode.addressOf(params, data, data.index + 1),
        ),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Screen, ProfileSubject>
  > = {
    prev: ({ data }) => Visible.when(PageWindow.hasPrev(data.index)),
    next: ({ data }) =>
      Visible.when(PageWindow.hasNext(data.index, data.total)),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Screen, ProfileSubject>): Promise<Result<Data, DomainError>> {
    if (context.subject === undefined) throw new Error('отзывы без субъекта');
    const target = params.userId ?? context.subject.uuid;
    const owner = target === context.subject.uuid;

    const [listed, stats] = await Promise.all([
      owner
        ? read(ListMyReviewsUcDef, {})
        : read(ListReviewsAboutUcDef, { userId: target }),
      read(GetUserReviewStatsUcDef, { userId: target }),
    ]);
    if (!listed.ok) return listed;
    const streams = stats.ok ? { streams: stats.value.streams } : {};

    const { reviews } = listed.value;
    // Номер больше последнего — последний отзыв; `index` — фактический.
    const {
      rows: [review],
      page: index,
    } = PageWindow.of(reviews, params.page, 1);
    if (review === undefined) {
      return ok({ owner, index: 0, total: 0, ...streams });
    }

    const [occasions, stream] = await Promise.all([
      read(GetReviewOccasionsUcDef, { campaignIds: [review.campaignId] }),
      read(GetStreamUcDef, { streamId: review.scopeId }),
    ]);
    if (!occasions.ok) return occasions;
    const card = ProfileReviewCard.of(
      { recipientId: target, review },
      occasions.value.occasions[0],
    );
    const users = await read(GetUsersByIdsUcDef, { userIds: card.people });
    if (!users.ok) return users;

    const names = new Map(users.value.map((user) => [user.uuid, user.name]));
    return ok({
      owner,
      review: card.build(
        names,
        stream.ok
          ? { title: stream.value.title, startDate: stream.value.startDate }
          : undefined,
      ),
      index,
      total: reviews.length,
      ...streams,
    });
  }

  /** Адрес соседней страницы: чужому — с тем же `userId`, своему — без него. */
  private static addressOf(params: Params, data: Data, page: number) {
    return data.owner || params.userId === undefined
      ? { page }
      : { userId: params.userId, page };
  }
}
