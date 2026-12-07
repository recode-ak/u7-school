import {
  AlumniReviewScreenDef,
  CourseCardScreenDef,
  CourseWishScreenDef,
  MentorStreamsScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
  QuestionnaireScreenDef,
  ReviewHubScreenDef,
  ReviewInputScreenDef,
  SchoolHubScreenDef,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamEnrolledScreenDef,
  StreamInviteScreenDef,
  StreamLeftScreenDef,
  StudyHubScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { UiIds } from 'dmg-ui';
import * as v from 'valibot';
import { Routes } from '../controllers/shared/routes';
import type { LegacyExitCode } from './bridge.types';
import { ExitCodeById } from './exit-code-by-id';
import type { LearningGoal } from './learning-bridge-controller.types';

// Константы моста перехода: бот на двух механизмах UI.

/**
 * Якорь моста в старой сессии: путь `school/bridge` значит, что живой экран
 * человека — у беседы. Мост клавиатур не рисует; путь меняет любой переход
 * старого механизма.
 */
export const SCHOOL_BRIDGE = {
  controller: 'school',
  story: 'bridge',
  path: 'school/bridge',
  code: 'school:bridge:open',
  /** Якорь без передачи: занимает путь старой сессии, когда человек вошёл в беседу мимо моста. */
  hold: 'school:bridge:hold',
} as const;

/** Второй якорь моста — курсы: каталог и экраны желаний открывает беседа. */
export const COURSE_BRIDGE = {
  controller: 'course',
  story: 'bridge',
  path: 'course/bridge',
} as const;

/** Третий якорь моста — отзывы: хаб, кампании и отзывы потока открывает беседа. */
export const PEER_REVIEW_BRIDGE = {
  controller: 'peer-review',
  story: 'bridge',
  path: 'peer-review/bridge',
} as const;

/** Четвёртый якорь моста — потоки: каталог, карточка и действия потока открывает беседа. */
export const STREAM_BRIDGE = {
  controller: 'stream',
  story: 'bridge',
  path: 'stream/bridge',
} as const;

/** Пятый якорь моста — учёба: хаб, программа и прогресс записи открывает беседа. */
export const LEARNING_BRIDGE = {
  controller: 'learning',
  story: 'bridge',
  path: 'learning/bridge',
} as const;

/** Шестой якорь моста — менторинг: свои потоки, студенты потока и прогресс записи. */
export const MENTOR_BRIDGE = {
  controller: 'mentor',
  story: 'bridge',
  path: 'mentor/bridge',
} as const;

/**
 * Путь якоря моста `learning` — тот же формат, что у `stream`: цель адреса
 * экрана учёбы. Карточку и программу потока открывает якорь моста `stream`
 * (`STREAM_BRIDGE_ANCHOR` в `bridge.codes.ts`): его цели уже описаны там.
 */
export const LEARNING_BRIDGE_ANCHOR = {
  /** Якорь с любой целью моста: хаб, хаб потока, прогресс записи студента. */
  to: (goal: LearningGoal): string => `learning:bridge:${goal}`,
} as const;

/** Пути старой сессии, при которых живой экран человека — у беседы. */
export const BRIDGE_PATHS: readonly string[] = [
  SCHOOL_BRIDGE.path,
  COURSE_BRIDGE.path,
  PEER_REVIEW_BRIDGE.path,
  STREAM_BRIDGE.path,
  LEARNING_BRIDGE.path,
  MENTOR_BRIDGE.path,
];

/** Приставка id сигнала входа в беседу: с id апдейтов (`String(update_id)`) не пересекается. */
export const BRIDGE_ENTER_ID_PREFIX = 'bridge:';

const ids = new UiIds(OpenSchoolUiSetDef);

/**
 * Выходы беседы в старый механизм: экран беседы → имя выхода → код экрана
 * старого. Данные выхода — недоверенная строка кода: схема выхода экрана
 * проверяется повторно.
 *
 * Единственный выход в старый механизм — анкета.
 */
export const LEGACY_EXIT_CODES: ReadonlyMap<
  string,
  ReadonlyMap<string, LegacyExitCode>
> = new Map<string, ReadonlyMap<string, LegacyExitCode>>([
  [
    ids.screen(CourseWishScreenDef),
    new Map([
      [
        'questionnaire',
        ExitCodeById.of(
          CourseWishScreenDef.exits.questionnaire.data,
          'courseId',
          Routes.questionnaire.resume,
        ),
      ],
    ]),
  ],
]);

/**
 * Выходы, которые беседа исполняет сама: экран беседы → имена выходов. В
 * старый механизм не идут, поэтому в `LEGACY_EXIT_CODES` их нет.
 */
export const CONVERSATION_EXITS: ReadonlyMap<
  string,
  ReadonlySet<string>
> = new Map<string, ReadonlySet<string>>([
  [ids.screen(ReviewInputScreenDef), new Set(['sent', 'updated'])],
  [ids.screen(SchoolHubScreenDef), new Set(['mainMenu'])],
  [ids.screen(CourseCardScreenDef), new Set(['mainMenu'])],
  [ids.screen(ModuleWishScreenDef), new Set(['mainMenu'])],
  [ids.screen(StreamInviteScreenDef), new Set(['mainMenu'])],
  [ids.screen(StreamCatalogScreenDef), new Set(['mainMenu'])],
  [ids.screen(StreamCardScreenDef), new Set(['mainMenu'])],
  [ids.screen(MentorStreamsScreenDef), new Set(['mainMenu'])],
  [ids.screen(ReviewHubScreenDef), new Set(['mainMenu'])],
  [ids.screen(StreamEnrolledScreenDef), new Set(['study', 'mainMenu'])],
  [ids.screen(StreamLeftScreenDef), new Set(['mainMenu'])],
  [ids.screen(AlumniReviewScreenDef), new Set(['mainMenu'])],
  [ids.screen(StudyHubScreenDef), new Set(['mainMenu'])],
  [ids.screen(StudyProgressScreenDef), new Set(['mainMenu'])],
  [
    ids.screen(QuestionnaireScreenDef),
    new Set(['completed', 'reconsidered', 'abandoned', 'skipped']),
  ],
]);

const BridgeChatSchema = v.looseObject({ id: v.number(), type: v.string() });

const BridgeSenderSchema = v.looseObject({ id: v.number() });

/**
 * Поля сырого апдейта, по которым мост решает, чей он. Типам транспорта мост
 * не верит; `text` и `data` — `unknown`: их форму проверяет правило.
 */
export const BRIDGE_UPDATE_SCHEMA = v.looseObject({
  update_id: v.number(),
  message: v.optional(
    v.looseObject({
      chat: BridgeChatSchema,
      from: v.optional(BridgeSenderSchema),
      text: v.optional(v.unknown()),
    }),
  ),
  callback_query: v.optional(
    v.looseObject({
      from: BridgeSenderSchema,
      data: v.optional(v.unknown()),
      message: v.optional(v.looseObject({ chat: BridgeChatSchema })),
    }),
  ),
  chat_member: v.optional(v.looseObject({ chat: BridgeChatSchema })),
  my_chat_member: v.optional(v.looseObject({ chat: BridgeChatSchema })),
  chat_join_request: v.optional(v.looseObject({ chat: BridgeChatSchema })),
});
