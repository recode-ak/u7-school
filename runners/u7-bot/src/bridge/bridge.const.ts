import {
  AlumniReviewScreenDef,
  CourseCardScreenDef,
  CourseWishScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
  ReviewHubScreenDef,
  ReviewInputScreenDef,
  SchoolHubScreenDef,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamCreateScreenDef,
  StreamEnrolledScreenDef,
  StreamInviteScreenDef,
  StreamLeftScreenDef,
  StreamModulePickScreenDef,
  StudyHubScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { UiIds } from 'dmg-ui';
import * as v from 'valibot';
import { Routes } from '../controllers/shared/routes';
import type { MenuButton } from '../core/u7-menu';
import { APP_CODES } from '../shared/app-codes';
import { LEARNING_CODES, MENTOR_MONITOR_CODES } from './bridge.codes';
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
];

/**
 * Кнопка меню мост-контроллера — копия кнопки прежнего хаба школы.
 * `action` — полный код: меню моста не префиксуется именем контроллера.
 */
export const SCHOOL_BRIDGE_MENU_BUTTON: MenuButton = {
  kind: 'callback',
  text: '🏫 Школа',
  action: 'school:hub:open',
  priority: 10,
  description: '🏫 Школа — визитная карточка, менторы, потоки и сообщество',
};

/** Кнопка меню мост-контроллера курсов — копия кнопки прежнего каталога. */
export const COURSE_BRIDGE_MENU_BUTTON: MenuButton = {
  kind: 'callback',
  text: '📖 Курсы',
  action: 'course:course-catalog:list',
  priority: 12,
  description: '📖 Курсы — каталог учебных курсов и их структура',
};

/** Кнопка меню мост-контроллера отзывов — копия кнопки прежнего хаба; показывается при живых кампаниях. */
export const PEER_REVIEW_BRIDGE_MENU_BUTTON: MenuButton = {
  kind: 'callback',
  text: '💬 Отзывы',
  action: 'peer-review:my-reviews:hub',
  priority: 25,
  description: '💬 Отзывы — расскажи об учёбе участникам потока',
};

/**
 * Кнопка меню моста `learning` — «🎓 Моя учёба»: копия кнопки прежнего хаба.
 * Видна при любой записи человека — учится, окончил или ушёл.
 */
export const LEARNING_BRIDGE_MENU_BUTTON: MenuButton = {
  kind: 'callback',
  text: '🎓 Моя учёба',
  action: LEARNING_CODES.hub,
  priority: 20,
  description: '🎓 Моя учёба — доступ к твоим учебным материалам',
};

/** Приставка id сигнала входа в беседу: с id апдейтов (`String(update_id)`) не пересекается. */
export const BRIDGE_ENTER_ID_PREFIX = 'bridge:';

const toMainMenu: LegacyExitCode = () => APP_CODES.mainMenu;

/** «🎓 Моя учёба» — тот же код, что у кнопки меню моста `learning`. */
const toStudy: LegacyExitCode = () => LEARNING_CODES.hub;

const ids = new UiIds(OpenSchoolUiSetDef);

/**
 * Выходы беседы в старый механизм: экран беседы → имя выхода → код экрана
 * старого. Данные выхода — недоверенная строка кода: схема выхода экрана
 * проверяется повторно.
 */
export const LEGACY_EXIT_CODES: ReadonlyMap<
  string,
  ReadonlyMap<string, LegacyExitCode>
> = new Map<string, ReadonlyMap<string, LegacyExitCode>>([
  [ids.screen(SchoolHubScreenDef), new Map([['mainMenu', toMainMenu]])],
  [ids.screen(CourseCardScreenDef), new Map([['mainMenu', toMainMenu]])],
  [ids.screen(ModuleWishScreenDef), new Map([['mainMenu', toMainMenu]])],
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
  [ids.screen(StreamInviteScreenDef), new Map([['mainMenu', toMainMenu]])],
  [ids.screen(StreamCatalogScreenDef), new Map([['mainMenu', toMainMenu]])],
  [
    ids.screen(StreamCardScreenDef),
    new Map([
      [
        'students',
        ExitCodeById.of(
          StreamCardScreenDef.exits.students.data,
          'streamId',
          Routes.mentor.monitorStudents,
        ),
      ],
      ['myStreams', () => Routes.mentor.myStreams],
      ['mainMenu', toMainMenu],
    ]),
  ],
  [
    ids.screen(StreamModulePickScreenDef),
    new Map([['myStreams', () => Routes.mentor.myStreams]]),
  ],
  [
    ids.screen(StreamCreateScreenDef),
    new Map([['myStreams', () => Routes.mentor.myStreams]]),
  ],
  [ids.screen(ReviewHubScreenDef), new Map([['mainMenu', toMainMenu]])],
  [
    ids.screen(StreamEnrolledScreenDef),
    new Map([
      ['study', toStudy],
      ['mainMenu', toMainMenu],
    ]),
  ],
  [ids.screen(StreamLeftScreenDef), new Map([['mainMenu', toMainMenu]])],
  [ids.screen(AlumniReviewScreenDef), new Map([['mainMenu', toMainMenu]])],
  [ids.screen(StudyHubScreenDef), new Map([['mainMenu', toMainMenu]])],
  [
    ids.screen(StudyProgressScreenDef),
    new Map([
      [
        'result',
        ExitCodeById.of(
          StudyProgressScreenDef.exits.result.data,
          'studentId',
          MENTOR_MONITOR_CODES.complete,
        ),
      ],
      [
        'history',
        ExitCodeById.of(
          StudyProgressScreenDef.exits.history.data,
          'studentId',
          MENTOR_MONITOR_CODES.history,
        ),
      ],
      ['mainMenu', toMainMenu],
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
> = new Map([[ids.screen(ReviewInputScreenDef), new Set(['sent', 'updated'])]]);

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
