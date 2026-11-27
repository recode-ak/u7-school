import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
  SchoolHubScreenDef,
  StreamInviteScreenDef,
} from '@u7-scl/ui';
import { UiIds } from 'dmg-ui';
import * as v from 'valibot';
import { Routes } from '../controllers/shared/routes';
import type { MenuButton } from '../core/u7-menu';
import { APP_CODES } from '../shared/app-codes';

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

/** Пути старой сессии, при которых живой экран человека — у беседы. */
export const BRIDGE_PATHS: readonly string[] = [
  SCHOOL_BRIDGE.path,
  COURSE_BRIDGE.path,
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

/** Приставка id сигнала входа в беседу: с id апдейтов (`String(update_id)`) не пересекается. */
export const BRIDGE_ENTER_ID_PREFIX = 'bridge:';

/**
 * Код экрана старого по данным выхода; `undefined` — выход не принят
 * (данные не по схеме выхода экрана или не те, что код вставляет в строку).
 */
export type LegacyExitCode = (data: unknown) => string | undefined;

const toMainMenu: LegacyExitCode = () => APP_CODES.mainMenu;

/**
 * Код по полю-идентификатору данных выхода: данные проходят схему выхода
 * экрана, поле — строка. Данных нет или не по схеме — `undefined`.
 */
const withId =
  (
    schema: v.GenericSchema | undefined,
    field: string,
    code: (id: string) => string,
  ): LegacyExitCode =>
  (data) => {
    if (schema === undefined) return undefined;
    const parsed = v.safeParse(schema, data);
    if (!parsed.success) return undefined;
    const output: unknown = parsed.output;
    const id =
      typeof output === 'object' && output !== null
        ? (output as Record<string, unknown>)[field]
        : undefined;
    return typeof id === 'string' ? code(id) : undefined;
  };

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
  [
    ids.screen(SchoolHubScreenDef),
    new Map([
      ['streams', () => Routes.stream.catalogList],
      ['mainMenu', toMainMenu],
    ]),
  ],
  [ids.screen(CourseCardScreenDef), new Map([['mainMenu', toMainMenu]])],
  [ids.screen(ModuleWishScreenDef), new Map([['mainMenu', toMainMenu]])],
  [
    ids.screen(CourseWishScreenDef),
    new Map([
      [
        'questionnaire',
        withId(
          CourseWishScreenDef.exits.questionnaire.data,
          'courseId',
          Routes.questionnaire.resume,
        ),
      ],
      ['mainMenu', toMainMenu],
    ]),
  ],
  [
    ids.screen(StreamInviteScreenDef),
    new Map([
      [
        'enroll',
        withId(
          StreamInviteScreenDef.exits.enroll.data,
          'streamId',
          Routes.stream.enroll,
        ),
      ],
      ['mainMenu', toMainMenu],
    ]),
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
