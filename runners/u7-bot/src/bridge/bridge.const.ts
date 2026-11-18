import type { MenuButton } from '@u7-scl/bot/u7-menu';
import { OpenSchoolUiSetDef, SchoolHubScreenDef } from '@u7-scl/ui';
import { UiIds } from 'dmg-ui';
import * as v from 'valibot';
import { Routes } from '../controllers/shared/routes';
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
} as const;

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

/** Приставка id сигнала входа в беседу: с id апдейтов (`String(update_id)`) не пересекается. */
export const BRIDGE_ENTER_ID_PREFIX = 'bridge:';

/** Выходы беседы в старый механизм: экран беседы → имя выхода → код экрана старого. */
export const LEGACY_EXIT_CODES: ReadonlyMap<
  string,
  ReadonlyMap<string, string>
> = new Map([
  [
    new UiIds(OpenSchoolUiSetDef).screen(SchoolHubScreenDef),
    new Map([
      ['streams', Routes.stream.catalogList],
      ['mainMenu', APP_CODES.mainMenu],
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
