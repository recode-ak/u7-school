import {
  GetStudentInStreamUcDef,
  ListOwnStudentsUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  OpenSchoolUiSetDef,
  StudyHubScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import * as v from 'valibot';
import { dispatchModuleUc } from '../core/dispatch-uc';
import type { U7BotActor } from '../core/u7-bot-app-meta';
import { U7BotController } from '../core/u7-bot-controller';
import type { U7BotUiStory } from '../core/u7-bot-ui-story';
import type { MenuButton } from '../core/u7-menu';
import type { DialogResponse } from '../legacy-ui';
import { ActiveStreamLookup } from './active-stream-lookup';
import { STREAM_BRIDGE_ANCHOR } from './bridge.codes';
import {
  LEARNING_BRIDGE,
  LEARNING_BRIDGE_ANCHOR,
  LEARNING_BRIDGE_MENU_BUTTON,
} from './bridge.const';
import type { Handoffs } from './handoffs';

/** Id из кода прежней кнопки — недоверенная строка: адрес собирается только по схеме экрана. */
const UuidSchema = v.pipe(v.string(), v.uuid());

/**
 * Контроллер `learning` старого механизма на время моста: любой код
 * `learning:*` из прошлых сообщений учёбы ведёт на экран беседы — хаб учёбы,
 * хаб и прогресс записи, — а программа и карточка потока открываются
 * делегатом мосту `stream` по живой записи актора. Мост ничего не исполняет:
 * читает `listOwnStudents` (меню), `getActiveStudent` (программа, уход) и
 * `getStudentInStream` (прогресс: код несёт поток, а адрес общего экрана —
 * запись студента).
 * Кнопка меню «🎓 Моя учёба» несёт код прошлых сообщений меню. Сторис нет.
 * @see runners/u7-bot/src/bridge/learning-bridge-controller.test.ts
 */
export class LearningBridgeController extends U7BotController {
  readonly name = LEARNING_BRIDGE.controller;

  protected override readonly stories: U7BotUiStory[] = [];

  private readonly codec = new AddressCodec(OpenSchoolUiSetDef);

  private readonly activeStream = new ActiveStreamLookup({
    source: 'learning-bridge',
    refusal: 'живая запись по коду учёбы: отказ чтения, открыт хаб',
  });

  constructor(private readonly handoffs: Handoffs) {
    super();
  }

  /**
   * Кнопка «🎓 Моя учёба» при любой своей записи — учится, окончил или ушёл;
   * отказ `listOwnStudents` — бросок: меню скроет кнопку и запишет warn.
   */
  override async menuButtons(actor: U7BotActor): Promise<MenuButton[]> {
    const res = await dispatchModuleUc(
      StreamModuleDef,
      ListOwnStudentsUcDef.command({}),
      {
        resolve: this.resolve,
        caller: actor,
        telegramId: actor.user.view().telegramId,
        warn: this.activeStream.warnUc,
      },
    );
    if (!res.ok) throw new Error(res.error.code);
    return res.value.length === 0 ? [] : [LEARNING_BRIDGE_MENU_BUTTON];
  }

  override async handleCallback(
    data: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const anchor = `${LEARNING_BRIDGE.story}:`;
    if (!data.startsWith(anchor)) {
      return { delegate: { path: await this.anchorPath(data, actor) } };
    }
    this.handoffs.toOpenSchool(
      String(actor.user.view().telegramId),
      this.address(data.slice(anchor.length)),
    );
    return {};
  }

  /**
   * Путь якоря по коду прежней кнопки: своя цель учёбы либо делегат мосту
   * `stream` — там живут карточка и программа потока. Неизвестный код — хаб.
   */
  private async anchorPath(data: string, actor: U7BotActor): Promise<string> {
    const [story, action, first, second] = data.split(':');
    if (story === 'step-view') {
      const streamId = LearningBridgeController.stepViewStream(
        action,
        first,
        second,
      );
      return streamId === undefined
        ? LEARNING_BRIDGE_ANCHOR.to('hub')
        : LEARNING_BRIDGE_ANCHOR.to(`hub:${streamId}`);
    }
    if (story === 'progress') {
      return action === 'progress' &&
        first !== undefined &&
        second === undefined &&
        v.is(UuidSchema, first)
        ? this.progressAnchor(first, actor)
        : LEARNING_BRIDGE_ANCHOR.to('hub');
    }
    if (story === 'nav-tree') return this.liveStreamAnchor(actor, 'program');
    if (
      story === 'hub' &&
      action === 'my-study' &&
      (first === 'leave' || first === 'leave-confirm') &&
      second === undefined
    ) {
      return this.liveStreamAnchor(actor, 'card');
    }
    return LEARNING_BRIDGE_ANCHOR.to('hub');
  }

  /**
   * Поток из кода «✅ Выполнено» и листания: `step-view` адресом шага не
   * считается — открывается хаб этого потока. Поток не по схеме — `undefined`
   * (хаб без параметров).
   */
  private static stepViewStream(
    action: string | undefined,
    first: string | undefined,
    second: string | undefined,
  ): string | undefined {
    if (action === 'complete' && first !== undefined && second !== undefined) {
      return v.is(UuidSchema, first) ? first : undefined;
    }
    if (action === 'my-study' && first === 'view' && second !== undefined) {
      return v.is(UuidSchema, second) ? second : undefined;
    }
    return undefined;
  }

  /**
   * Якорь прогресса своей записи в потоке из кода: id записи берёт домен
   * (`getStudentInStream`), не код. Записи нет, отказ чтения или id записи не
   * по схеме экрана — хаб.
   */
  private async progressAnchor(
    streamId: string,
    actor: U7BotActor,
  ): Promise<string> {
    const res = await dispatchModuleUc(
      StreamModuleDef,
      GetStudentInStreamUcDef.command({ streamId }),
      {
        resolve: this.resolve,
        caller: actor,
        telegramId: actor.user.view().telegramId,
        warn: this.activeStream.warnUc,
      },
    );
    if (!res.ok) {
      this.activeStream.warnRefusal(
        'запись актора по коду прогресса: отказ чтения, открыт хаб',
        res.error.code,
      );
      return LEARNING_BRIDGE_ANCHOR.to('hub');
    }
    const studentId = res.value.student?.uuid;
    return typeof studentId === 'string' &&
      v.is(StudyProgressScreenDef.params, { studentId })
      ? LEARNING_BRIDGE_ANCHOR.to(`progress:${studentId}`)
      : LEARNING_BRIDGE_ANCHOR.to('hub');
  }

  /** Делегат мосту `stream` на карточку или программу потока живой записи. */
  private async liveStreamAnchor(
    actor: U7BotActor,
    goal: 'card' | 'program',
  ): Promise<string> {
    const streamId = await this.activeStream.streamOf(actor, this.resolve);
    if (streamId === undefined) return LEARNING_BRIDGE_ANCHOR.to('hub');
    return goal === 'card'
      ? STREAM_BRIDGE_ANCHOR.card(streamId)
      : STREAM_BRIDGE_ANCHOR.program(streamId);
  }

  /** Адрес экрана цели; цель неизвестна или id не по схеме — хаб без параметров. */
  private address(goal: string): AddressJson {
    const [kind, id, extra] = goal.split(':');
    if (extra === undefined) {
      if (
        kind === 'hub' &&
        id !== undefined &&
        v.is(StudyHubScreenDef.params, { streamId: id })
      ) {
        return this.codec.encode(StudyHubScreenDef.at({ streamId: id }));
      }
      if (
        kind === 'progress' &&
        id !== undefined &&
        v.is(StudyProgressScreenDef.params, { studentId: id })
      ) {
        return this.codec.encode(StudyProgressScreenDef.at({ studentId: id }));
      }
    }
    return this.codec.encode(StudyHubScreenDef.at({}));
  }
}
