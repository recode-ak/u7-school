import {
  AUTHOR_ROLE,
  RECIPIENT_ROLE,
  type ReviewDirection,
  type ReviewEvents,
} from '@u7-scl/domain/peer-review/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  type ReviewReceivedNotificationDef,
  ScopeReviewsScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof ReviewReceivedNotificationDef;
type Payload = EventOf<typeof ReviewEvents.created>['payload'];
type Relation = 'classmate' | 'student' | 'mentor';

/** Кем автор приходится адресату. */
class ReviewRelation {
  private constructor() {}

  /** По направлению отзыва: студент студенту — одногруппник, иначе роль автора. */
  static of(direction: ReviewDirection): Relation {
    return AUTHOR_ROLE[direction] === 'student' &&
      RECIPIENT_ROLE[direction] === 'student'
      ? 'classmate'
      : AUTHOR_ROLE[direction];
  }
}

/** Код `reviewReceived`: имя автора читается от имени адресата, роль — из направления; ссылка — карточка этого отзыва в отзывах потока. */
export class ReviewReceivedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const created = payload as Payload;
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [created.authorId],
    });
    if (!users.ok) return users;
    const name = users.value.find(
      (user) => user.uuid === created.authorId,
    )?.name;
    return ok({
      ...(name === undefined ? {} : { name }),
      relation: ReviewRelation.of(created.direction),
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const created = payload as Payload;
    return [
      ScopeReviewsScreenDef.at({
        streamId: created.scopeId,
        page: 0,
        reviewId: created.reviewId,
      }),
    ];
  }
}
