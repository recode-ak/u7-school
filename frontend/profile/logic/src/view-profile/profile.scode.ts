import { GetUserReviewStatsUcDef } from '@u7-scl/domain/peer-review/contract';
import type { UserStudyRow } from '@u7-scl/domain/stream/contract';
import { GetUserUcDef } from '@u7-scl/domain/user/contract';
import { ProfilePerson, Visible } from '@u7-scl/fe-app';
import {
  ProfileAuthoringScreenDef,
  ProfileMentoringScreenDef,
  ProfileMessageScreenDef,
  ProfileReviewsScreenDef,
  ProfileScreenDef,
  ProfileSettingsScreenDef,
  ProfileStudyScreenDef,
  STUDY_ROWS_SHOWN,
  type StudyRowVo,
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
import { DirectChannelGate } from '../direct-channel-gate';
import type { ProfileFacts } from '../profile-facts.types';
import type { ProfileSubject } from '../profile-subject.types';
import { ProfileAchievements } from './profile-achievements';
import { ProfileWindows } from './profile-windows';

type Screen = typeof ProfileScreenDef;

/**
 * Код карточки «Профиль»: цель — `userId` адреса, без него — субъект; свой —
 * цель совпала с субъектом. Данные от «свой» не зависят: от него только
 * действия владельца. Запись человека — обязательное чтение, остальные пять
 * идут параллельно и декоративны: отказ скрывает строку или достижение.
 *
 * @see ./profile.scode.test.ts
 */
export class ProfileScreenCode extends ScreenCode<Screen, ProfileSubject> {
  override readonly actions: Partial<ActionSteps<Screen, ProfileSubject>> = {
    rename: { done: () => ProfileScreenDef.exits.renamed.with() },
    settings: { done: () => ProfileSettingsScreenDef.at({}) },
    study: {
      done: ({ data }) =>
        ProfileStudyScreenDef.at({ userId: data.person.uuid }),
    },
    mentoring: {
      done: ({ data }) =>
        ProfileMentoringScreenDef.at({ userId: data.person.uuid }),
    },
    authoring: {
      done: ({ data }) =>
        ProfileAuthoringScreenDef.at({ userId: data.person.uuid }),
    },
    myReviews: { done: () => ProfileReviewsScreenDef.at({ page: 0 }) },
    reviews: {
      done: ({ data }) =>
        ProfileReviewsScreenDef.at({ userId: data.person.uuid, page: 0 }),
    },
    message: {
      done: ({ data }) =>
        ProfileMessageScreenDef.at({ toUserId: data.person.uuid }),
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
    message: ({ data }) =>
      data.owner
        ? Availability.hidden()
        : DirectChannelGate.of(data.person).availability(),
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

    const streams = earned.study?.streams ?? [];
    return ok({
      person: ProfilePerson.of(user.value),
      createdAt: user.value.createdAt,
      owner: userId === context.subject.uuid,
      studies: {
        rows: streams.slice(0, STUDY_ROWS_SHOWN).map(ProfileScreenCode.rowOf),
        more: Math.max(streams.length - STUDY_ROWS_SHOWN, 0),
      },
      achievements: earned.kinds,
      ...(reviews.ok ? { reviewsReceived: reviews.value.received } : {}),
      communityUrl: this.facts.communityUrl,
    });
  }

  /** Строка потока: название (если поток найден) и исход как есть. */
  private static rowOf(row: UserStudyRow): StudyRowVo {
    return {
      ...(row.title === undefined ? {} : { title: row.title }),
      status: row.status,
      ...(row.cause === undefined ? {} : { cause: row.cause }),
    };
  }
}
