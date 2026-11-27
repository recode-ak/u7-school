import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
} from '@u7-scl/ui';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import * as v from 'valibot';
import type { U7BotActor } from '../core/u7-bot-app-meta';
import { U7BotController } from '../core/u7-bot-controller';
import type { U7BotUiStory } from '../core/u7-bot-ui-story';
import type { MenuButton } from '../core/u7-menu';
import type { DialogResponse } from '../legacy-ui';
import { COURSE_BRIDGE, COURSE_BRIDGE_MENU_BUTTON } from './bridge.const';
import type { Handoffs } from './handoffs';

/** Id из кода прежней кнопки — недоверенная строка: адрес собирается только из uuid. */
const UuidSchema = v.pipe(v.string(), v.uuid());

/**
 * Контроллер `course` старого механизма на время моста перехода: вход в
 * каталог и кнопки прежних сообщений ведут в беседу. Любой код `course:*`
 * (кроме якоря) делегируется на якорь `course:bridge:<цель>` — переход
 * меняет путь и сдвигает штамп, ответ без экрана гасит прежний экран.
 * Цель — действие прежнего кода каталога и id: на якоре записывается передача
 * «в беседу» с адресом экрана (желание модуля, желание курса, иначе каталог).
 * Сторис нет — `/help` общий.
 */
export class CourseBridgeController extends U7BotController {
  readonly name = COURSE_BRIDGE.controller;

  protected override readonly stories: U7BotUiStory[] = [];

  private readonly codec = new AddressCodec(OpenSchoolUiSetDef);

  constructor(private readonly handoffs: Handoffs) {
    super();
  }

  override async menuButtons(): Promise<MenuButton[]> {
    return [COURSE_BRIDGE_MENU_BUTTON];
  }

  override async handleCallback(
    data: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const anchor = `${COURSE_BRIDGE.story}:`;
    if (!data.startsWith(anchor)) {
      return {
        delegate: {
          path: `${COURSE_BRIDGE.controller}:${anchor}${CourseBridgeController.goal(data)}`,
        },
      };
    }
    this.handoffs.toOpenSchool(
      String(actor.user.view().telegramId),
      this.address(data.slice(anchor.length)),
    );
    return {};
  }

  /**
   * Цель прежнего кода каталога (`course-catalog:<действие>:<id>`) —
   * `<действие>:<id>` для известных действий, иначе `list`.
   */
  private static goal(data: string): string {
    const [story, action, id] = data.split(':');
    const known = ['wish', 'cancel-mod', 'cancel', 'apply'];
    if (story !== 'course-catalog' || action === undefined) return 'list';
    if (id === undefined || !known.includes(action)) return 'list';
    return `${action}:${id}`;
  }

  /** Адрес экрана цели; id не uuid или цель неизвестна — каталог. */
  private address(goal: string): AddressJson {
    const [action, id] = goal.split(':');
    if (id !== undefined && v.is(UuidSchema, id)) {
      if (action === 'wish' || action === 'cancel-mod') {
        return this.codec.encode(ModuleWishScreenDef.at({ moduleId: id }));
      }
      if (action === 'cancel' || action === 'apply') {
        return this.codec.encode(CourseWishScreenDef.at({ courseId: id }));
      }
    }
    return this.codec.encode(CourseCardScreenDef.at({}));
  }
}
