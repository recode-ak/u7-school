import {
  MentorStreamsScreenDef,
  OpenSchoolUiSetDef,
  StreamStudentsScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import * as v from 'valibot';
import type { U7BotActor } from '../core/u7-bot-app-meta';
import { U7BotController } from '../core/u7-bot-controller';
import type { U7BotUiStory } from '../core/u7-bot-ui-story';
import type { MenuButton } from '../core/u7-menu';
import type { DialogResponse } from '../legacy-ui';
import { MENTOR_BRIDGE_ANCHOR, STREAM_BRIDGE_ANCHOR } from './bridge.codes';
import { MENTOR_BRIDGE, MENTOR_BRIDGE_MENU_BUTTON } from './bridge.const';
import type { Handoffs } from './handoffs';
import type { MentorGoal } from './mentor-bridge-controller.types';

/** Id из кода прежней кнопки — недоверенная строка: адрес собирается только по схеме экрана. */
const UuidSchema = v.pipe(v.string(), v.uuid());

/** Запасная цель — «Мои потоки» без фильтра: прежний список открывался им по умолчанию. */
const STREAMS_ANCHOR = MENTOR_BRIDGE_ANCHOR.to('streams');

/** Действия прежнего монитора, ведущие на прогресс записи студента. */
const MONITOR_PROGRESS_ACTIONS: ReadonlySet<string> = new Set([
  'detail',
  'history',
  'mark-abandoned',
  'mark-abandoned-confirm',
  'complete',
]);

/** Итог студента с исходом в коде: исход выбирают на экране, код его не несёт. */
const MONITOR_OUTCOME_ACTIONS: ReadonlySet<string> = new Set([
  'complete-confirm',
  'complete-confirm-confirm',
]);

/** Действия прежней менторской карточки, ведущие на карточку потока беседы. */
const CARD_ACTIONS: ReadonlySet<string> = new Set([
  'view',
  'complete',
  'complete-confirm',
  'archive',
  'archive-confirm',
]);

/** Подписи фильтров списка в коде прежних тумблеров. */
const FILTERS: ReadonlySet<string> = new Set(['completed', 'archived']);

/**
 * Контроллер `mentor` старого механизма на время моста: любой код `mentor:*`
 * из прошлых сообщений менторинга ведёт на якорь `mentor:bridge:<цель>`, на
 * якоре — передача «в беседу» с адресом экрана-цели. Карточка, программа,
 * детали потока и мастер создания делегируются мосту `stream`, у которого эти
 * экраны уже есть. Мост ничего не читает в домене и ничего не исполняет:
 * запуск, завершение, архив, итог и снятие студента открывают экран, где
 * действие и подтверждение есть, — права решает экран. Неизвестный или битый
 * код ведёт в «Мои потоки»; id из кода в адрес попадает только по схеме
 * экрана-цели. Кнопка меню «🛠️ Менторинг» несёт код прежнего списка потоков.
 * Сторис нет.
 * @see runners/u7-bot/src/bridge/mentor-bridge-controller.test.ts
 */
export class MentorBridgeController extends U7BotController {
  readonly name = MENTOR_BRIDGE.controller;

  protected override readonly stories: U7BotUiStory[] = [];

  private readonly codec = new AddressCodec(OpenSchoolUiSetDef);

  constructor(private readonly handoffs: Handoffs) {
    super();
  }

  /**
   * Кнопка «🛠️ Менторинг» — ментору школы и администратору; роль ментора в
   * записи без списка школы инструментов не даёт, поэтому такой человек видит
   * меню без кнопки. Готовность кнопки не зависит от чтений домена.
   */
  override async menuButtons(actor: U7BotActor): Promise<MenuButton[]> {
    const visible = actor.user.isSchoolMentor() || actor.user.isAdmin();
    return visible ? [MENTOR_BRIDGE_MENU_BUTTON] : [];
  }

  override async handleCallback(
    data: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const anchor = `${MENTOR_BRIDGE.story}:`;
    if (!data.startsWith(anchor)) {
      return { delegate: { path: MentorBridgeController.anchorOf(data) } };
    }
    this.handoffs.toOpenSchool(
      String(actor.user.view().telegramId),
      this.address(data.slice(anchor.length)),
    );
    return {};
  }

  /**
   * Якорь по коду прежней кнопки (код приходит без имени контроллера): своя
   * цель менторинга либо делегат мосту `stream`. Неизвестный или битый код —
   * «Мои потоки»: утечки нет, экран читает только потоки субъекта.
   */
  private static anchorOf(data: string): string {
    const [story, action, ...args] = data.split(':');
    if (story === 'my-streams') {
      return MENTOR_BRIDGE_ANCHOR.to(
        MentorBridgeController.streamsGoal(action, args),
      );
    }
    if (story === 'monitor') {
      return MentorBridgeController.monitorAnchor(action, args);
    }
    if (story === 'view-stream-mentor') {
      return MentorBridgeController.mentorCardPath(action, args);
    }
    if (story === 'activate-stream') {
      const [id] = args;
      return action === 'activate' &&
        args.length === 1 &&
        id !== undefined &&
        v.is(UuidSchema, id)
        ? STREAM_BRIDGE_ANCHOR.card(id)
        : STREAMS_ANCHOR;
    }
    if (story === 'create-stream') {
      return action === 'start' && args.length === 0
        ? STREAM_BRIDGE_ANCHOR.to('create')
        : STREAMS_ANCHOR;
    }
    return STREAMS_ANCHOR;
  }

  /**
   * Фильтр списка по прежним тумблерам: «завершённые» и «архив» вместе — все
   * потоки; флаг не по паре `подпись:1` — список без фильтра.
   */
  private static streamsGoal(
    action: string | undefined,
    rest: readonly string[],
  ): MentorGoal {
    if (action !== 'list') return 'streams';
    const flags = new Set<string>();
    for (let i = 0; i < rest.length; i += 2) {
      const flag = rest[i];
      if (flag === undefined || rest[i + 1] !== '1' || !FILTERS.has(flag)) {
        return 'streams';
      }
      flags.add(flag);
    }
    if (flags.size === 2) return 'streams:all';
    if (flags.has('completed')) return 'streams:completed';
    if (flags.has('archived')) return 'streams:archived';
    return 'streams';
  }

  /** Код прежнего монитора: студенты потока — свой экран, студент — его прогресс. */
  private static monitorAnchor(
    action: string | undefined,
    args: readonly string[],
  ): string {
    const [id, ...rest] = args;
    if (id === undefined || !v.is(UuidSchema, id)) return STREAMS_ANCHOR;
    const name = action ?? '';
    if (rest.length > 0) {
      return MONITOR_OUTCOME_ACTIONS.has(name) && rest.length === 1
        ? MENTOR_BRIDGE_ANCHOR.to(`progress:${id}`)
        : STREAMS_ANCHOR;
    }
    if (name === 'students') return MENTOR_BRIDGE_ANCHOR.to(`students:${id}`);
    if (name === 'students-all') {
      return MENTOR_BRIDGE_ANCHOR.to(`students-all:${id}`);
    }
    const progress =
      MONITOR_PROGRESS_ACTIONS.has(name) || MONITOR_OUTCOME_ACTIONS.has(name);
    return progress
      ? MENTOR_BRIDGE_ANCHOR.to(`progress:${id}`)
      : STREAMS_ANCHOR;
  }

  /**
   * Код прежней менторской карточки: студенты и студент — свои экраны; сама
   * карточка, программа и детали — мост `stream`. Хвост листания программы
   * (`prog:<id>:project|lesson|step:…`) не переносится — открывается верхний
   * уровень программы; у остальных действий хвоста быть не должно.
   */
  private static mentorCardPath(
    action: string | undefined,
    args: readonly string[],
  ): string {
    const [id, ...rest] = args;
    if (id === undefined) return STREAMS_ANCHOR;
    if (action === 'prog') {
      return v.is(UuidSchema, id)
        ? STREAM_BRIDGE_ANCHOR.program(id)
        : STREAMS_ANCHOR;
    }
    if (!v.is(UuidSchema, id) || rest.length > 0) return STREAMS_ANCHOR;
    const name = action ?? '';
    if (name === 'students') return MENTOR_BRIDGE_ANCHOR.to(`students:${id}`);
    if (name === 'student-detail') {
      return MENTOR_BRIDGE_ANCHOR.to(`progress:${id}`);
    }
    if (name === 'program') return STREAM_BRIDGE_ANCHOR.program(id);
    if (name === 'details') return STREAM_BRIDGE_ANCHOR.details(id);
    if (CARD_ACTIONS.has(name)) return STREAM_BRIDGE_ANCHOR.card(id);
    return STREAMS_ANCHOR;
  }

  /** Адрес экрана цели; цель неизвестна или id не по схеме — «Мои потоки» без фильтра. */
  private address(goal: string): AddressJson {
    const [kind, id, extra] = goal.split(':');
    if (extra === undefined) {
      if (kind === 'streams') {
        if (id === undefined) {
          return this.codec.encode(MentorStreamsScreenDef.at({}));
        }
        if (id === 'completed' || id === 'archived' || id === 'all') {
          return this.codec.encode(MentorStreamsScreenDef.at({ filter: id }));
        }
      }
      if (
        kind === 'students' &&
        id !== undefined &&
        v.is(StreamStudentsScreenDef.params, { streamId: id })
      ) {
        return this.codec.encode(StreamStudentsScreenDef.at({ streamId: id }));
      }
      if (
        kind === 'students-all' &&
        id !== undefined &&
        v.is(StreamStudentsScreenDef.params, {
          streamId: id,
          showLeft: true,
        })
      ) {
        return this.codec.encode(
          StreamStudentsScreenDef.at({ streamId: id, showLeft: true }),
        );
      }
      if (
        kind === 'progress' &&
        id !== undefined &&
        v.is(StudyProgressScreenDef.params, { studentId: id })
      ) {
        return this.codec.encode(StudyProgressScreenDef.at({ studentId: id }));
      }
    }
    return this.codec.encode(MentorStreamsScreenDef.at({}));
  }
}
