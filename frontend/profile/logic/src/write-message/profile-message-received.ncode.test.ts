import { describe, expect, test } from 'bun:test';
import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetMessageUcDef,
  MessageErrors,
} from '@u7-scl/domain/messages/contract';
import {
  GetUserStudyUcDef,
  ListStreamsUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { ProfileReplyScreenDef, ProfileScreenDef } from '@u7-scl/ui';
import { CoreErrors, err, ok } from 'dmg-core';
import {
  MESSAGE_ID,
  messageViewOf,
  OWNER,
  personOf,
  studyRow,
  VIEWER,
} from '../profile-world.test-kit';
import { ProfileMessageReceivedNotificationCode } from './profile-message-received.ncode';

// Код уведомления адресату «Тебе написали»: события несут только
// идентификаторы, текст читается как участник (`getMessage`, обязательное
// чтение). Имя и достижения отправителя — декоративные чтения: отказ скрывает
// имя или достижение, уведомление уходит. Достижения — тем же классом и теми
// же источниками, что у карточки. Тексты — снимки примеров.

const payload = {
  messageId: MESSAGE_ID,
  fromUserId: OWNER,
  toUserId: VIEWER,
} as const;

const code = new ProfileMessageReceivedNotificationCode();

const SENDER = personOf();

/** Все источники отвечают: студент, ментор и автор. */
const fullStub = () =>
  new ReadStub()
    .answer(GetMessageUcDef, ok(messageViewOf()))
    .answer(GetUsersByIdsUcDef, ok([SENDER]))
    .answer(GetUserStudyUcDef, ok({ streams: [studyRow(1)] }))
    .answer(ListStreamsUcDef, ok([{ uuid: 'stream-1' }]))
    .answer(ListCoursesUcDef, ok([{ uuid: 'course-1', title: 'Курс 1' }]))
    .answer(ListModulesUcDef, ok([{ uuid: 'module-1', title: 'Модуль 1' }]));

const refused = err(CoreErrors.SERVER_INTERNAL.make());

describe('profileMessageReceived — данные', () => {
  test('все источники есть: человек, текст из getMessage, достижения в порядке набора', async () => {
    const result = await code.load({ payload, read: fullStub().read });

    expect(result).toEqual(
      ok({
        person: {
          uuid: OWNER,
          name: 'Марина Иванова',
          nick: 'marina_u7',
          nameSource: 'given',
        },
        achievements: ['student', 'mentor', 'author'],
        text: 'Привет! Можно вопрос по заданию?',
      }),
    );
  });

  test.each([
    [
      'имя (getUsersByIds)',
      GetUsersByIdsUcDef,
      fullStub(),
      false,
      ['student', 'mentor', 'author'],
    ],
    [
      'учёба (getUserStudy)',
      GetUserStudyUcDef,
      fullStub(),
      true,
      ['mentor', 'author'],
    ],
    [
      'потоки ментора (listStreams)',
      ListStreamsUcDef,
      fullStub(),
      true,
      ['student', 'author'],
    ],
    [
      'курсы (listCourses)',
      ListCoursesUcDef,
      fullStub().answer(ListModulesUcDef, ok([])),
      true,
      ['student', 'mentor'],
    ],
    [
      'модули (listModules)',
      ListModulesUcDef,
      fullStub().answer(ListCoursesUcDef, ok([])),
      true,
      ['student', 'mentor'],
    ],
  ] as const)(
    'отказ чтения: %s — уведомление готово без этого, текст на месте',
    async (_title, failed, stub, hasPerson, achievements) => {
      const result = await code.load({
        payload,
        read: stub.answer(failed, refused).read,
      });

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.person !== undefined).toBe(hasPerson);
      expect(result.value.achievements).toEqual([...achievements]);
      expect(result.value.text).toBe('Привет! Можно вопрос по заданию?');
    },
  );

  test('отказ getMessage — отказ загрузки, уведомления нет', async () => {
    const denied = MessageErrors.NOT_FOUND.make({ messageId: MESSAGE_ID });
    const stub = fullStub().answer(GetMessageUcDef, err(denied));

    const result = await code.load({ payload, read: stub.read });

    expect(result).toEqual(err(denied));
  });
});

describe('profileMessageReceived — чтения', () => {
  test('getMessage по messageId; остальное — по fromUserId; getUserStudy один раз; модули опубликованные; без limit', async () => {
    const stub = fullStub();

    await code.load({ payload, read: stub.read });

    const callOf = (uc: string) =>
      stub.calls.filter((call) => call.uc === uc).map((call) => call.input);
    expect(callOf('getMessage')).toStrictEqual([{ messageId: MESSAGE_ID }]);
    expect(callOf('getUsersByIds')).toStrictEqual([{ userIds: [OWNER] }]);
    expect(callOf('getUserStudy')).toStrictEqual([{ userId: OWNER }]);
    expect(callOf('listStreams')).toStrictEqual([{ mentorId: OWNER }]);
    expect(callOf('listCourses')).toStrictEqual([{ authorId: OWNER }]);
    expect(callOf('listModules')).toStrictEqual([
      { authorId: OWNER, status: 'published' },
    ]);
    expect(stub.calls).toHaveLength(6);
  });
});

describe('profileMessageReceived — ссылки', () => {
  test('два адреса в порядке: ответ на это сообщение отправителю, затем его профиль', () => {
    expect(code.links(undefined, payload)).toEqual([
      ProfileReplyScreenDef.at({ toUserId: OWNER, replyTo: MESSAGE_ID }),
      ProfileScreenDef.at({ userId: OWNER }),
    ]);
  });
});
