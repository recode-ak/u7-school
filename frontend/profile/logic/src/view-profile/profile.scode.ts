import { GetUserReviewStatsUcDef } from '@u7-scl/domain/peer-review/contract';
import { GetUserUcDef } from '@u7-scl/domain/user/contract';
import { ProfilePerson, Visible } from '@u7-scl/fe-app';
import {
  ProfileAuthoringScreenDef,
  ProfileMentoringScreenDef,
  ProfileReviewsScreenDef,
  ProfileScreenDef,
  ProfileSettingsScreenDef,
  ProfileStudyScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { ProfileFacts } from '../profile-facts.types';
import type { ProfileSubject } from '../profile-subject.types';
import { ProfileAchievements } from './profile-achievements';
import { ProfileWindows } from './profile-windows';

type Screen = typeof ProfileScreenDef;

/**
 * Код карточки «Профиль»: цель — `userId` адреса, без него — субъект; свой —
 * цель совпала с субъектом. Данные от «свой» не зависят: от него только
 * действия владельца. Запись человека — обязательное чтение, остальные пять
 * идут параллельно и декоративны: отказ скрывает строку сводки участия или
 * отзывов. Сводка участия — `ProfileAchievements`.
 *
 * @see ./profile.scode.test.ts
 */
export class ProfileScreenCode extends ScreenCode<Screen, ProfileSubject> {
  override readonly actions: Partial<ActionSteps<Screen, ProfileSubject>> = {
    rename: { done: () => ProfileScreenDef.exits.renamed.with() },
    settings: { done: () => ProfileSettingsScreenDef.at({}) },
    study: {
      done: ({ data }) =>
        ProfileStudyScreenDef.at({ userId: data.person.uuid, page: 0 }),
    },
    mentoring: {
      done: ({ data }) =>
        ProfileMentoringScreenDef.at({ userId: data.person.uuid, page: 0 }),
    },
    authoring: {
      done: ({ data }) =>
        ProfileAuthoringScreenDef.at({ userId: data.person.uuid, page: 0 }),
    },
    myReviews: { done: () => ProfileReviewsScreenDef.at({ page: 0 }) },
    reviews: {
      done: ({ data }) =>
        ProfileReviewsScreenDef.at({ userId: data.person.uuid, page: 0 }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Screen, ProfileSubject>
  > = {
    rename: ({ data }) => Visible.when(data.owner),
    settings: ({ data }) => Visible.when(data.owner),
    ...ProfileWindows.availability(),
    myReviews: ({ data }) =>
      Visible.when(data.owner && data.reviewsReceived !== undefined),
    reviews: ({ data }) =>
      Visible.when(!data.owner && data.reviewsReceived !== undefined),
  };

  constructor(private readonly facts: ProfileFacts) {
    super();
  }

  override async load({
    params,
    read,
    context,
  }: LoadContext<Screen, ProfileSubject>): Promise<
    Result<DataOf<Screen>, DomainError>
  > {
    if (context.subject === undefined) throw new Error('profile без субъекта');
    const userId = params.userId ?? context.subject.uuid;

    const [user, reviews, earned] = await Promise.all([
      read(GetUserUcDef, { uuid: userId }),
      read(GetUserReviewStatsUcDef, { userId }),
      ProfileAchievements.load(read, userId),
    ]);
    if (!user.ok) return user;

    return ok({
      person: ProfilePerson.of(user.value),
      createdAt: user.value.createdAt,
      owner: userId === context.subject.uuid,
      participation: earned.participation,
      ...(reviews.ok ? { reviewsReceived: reviews.value.received } : {}),
      communityUrl: this.facts.communityUrl,
    });
  }
}
