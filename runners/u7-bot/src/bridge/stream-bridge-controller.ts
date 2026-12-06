import {
  GetStudentProgressUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  OpenSchoolUiSetDef,
  RemoveCandidateScreenDef,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamDetailsScreenDef,
  StreamEnrollScreenDef,
  StreamModulePickScreenDef,
  StreamProgramScreenDef,
} from '@u7-scl/ui';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import * as v from 'valibot';
import { dispatchModuleUc } from '../core/dispatch-uc';
import type { U7BotActor } from '../core/u7-bot-app-meta';
import { U7BotController } from '../core/u7-bot-controller';
import type { U7BotUiStory } from '../core/u7-bot-ui-story';
import type { DialogResponse } from '../legacy-ui';
import { ActiveStreamLookup } from './active-stream-lookup';
import { MENTOR_BRIDGE_ANCHOR, STREAM_BRIDGE_ANCHOR } from './bridge.codes';
import { STREAM_BRIDGE } from './bridge.const';
import type { Handoffs } from './handoffs';
import type { MentorGoal } from './mentor-bridge-controller.types';
import type { StreamGoal } from './stream-bridge-controller.types';

/** Id из кода прежней кнопки — недоверенная строка: адрес собирается только по схеме экрана. */
const UuidSchema = v.pipe(v.string(), v.uuid());

/**
 * Контроллер `stream` старого механизма на время моста: любой код `stream:*`
 * из прошлых сообщений ведёт на якорь `stream:bridge:<цель>`, на якоре —
 * передача «в беседу» с адресом экрана-цели; «Студенты» и карточка студента —
 * делегат якорю моста `mentor`, у которого эти экраны есть. Мост ничего не
 * исполняет — только открывает экран и читает `getStudentProgress`, чтобы
 * найти экран по идентификатору записи: id из кода не доверяем, поток
 * определяет домен. Меню «🎓 Моя учёба» — у моста `learning`. Сторис нет.
 * @see runners/u7-bot/src/bridge/stream-bridge-controller.test.ts
 */
export class StreamBridgeController extends U7BotController {
  readonly name = STREAM_BRIDGE.controller;

  protected override readonly stories: U7BotUiStory[] = [];

  private readonly codec = new AddressCodec(OpenSchoolUiSetDef);

  private readonly activeStream = new ActiveStreamLookup({
    source: 'stream-bridge',
    refusal: 'живая запись по коду ухода: отказ чтения, открыт каталог',
  });

  constructor(private readonly handoffs: Handoffs) {
    super();
  }

  override async handleCallback(
    data: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const anchor = `${STREAM_BRIDGE.story}:`;
    if (!data.startsWith(anchor)) {
      return this.route(data, actor);
    }
    this.handoffs.toOpenSchool(
      String(actor.user.view().telegramId),
      this.address(data.slice(anchor.length)),
    );
    return {};
  }

  /** Код прежней кнопки: делегат якорю `stream` с целью либо якорю моста `mentor`. */
  private async route(
    data: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const [story, action, id] = data.split(':');
    if (story === 'view-stream') {
      const mentor = StreamBridgeController.mentorGoal(action, id);
      if (mentor !== undefined) {
        return { delegate: { path: MENTOR_BRIDGE_ANCHOR.to(mentor) } };
      }
    }
    if (story === 'inactivity') {
      return this.delegateTo(await this.inactivityGoal(action, id, actor));
    }
    return this.delegateTo(StreamBridgeController.goal(story, action, id));
  }

  private delegateTo(goal: StreamGoal): DialogResponse {
    return { delegate: { path: STREAM_BRIDGE_ANCHOR.to(goal) } };
  }

  /** Публичный список студентов и карточка студента — цели якоря моста `mentor`. */
  private static mentorGoal(
    action: string | undefined,
    id: string | undefined,
  ): MentorGoal | undefined {
    if (id === undefined || !v.is(UuidSchema, id)) return undefined;
    if (action === 'students') return `students:${id}`;
    if (action === 'student-detail') return `progress:${id}`;
    return undefined;
  }

  /**
   * Цель по коду карточки, программы и каталога: хвост адреса листания
   * программы (`prog:<id>:project|lesson|step:…`) не переносится — открывается
   * верхний уровень программы потока.
   */
  private static goal(
    story: string | undefined,
    action: string | undefined,
    id: string | undefined,
  ): StreamGoal {
    if (story === 'create-stream' && action === 'start' && id === undefined) {
      return 'create';
    }
    if (story === 'catalog') {
      if (action === 'list-with-completed') return 'catalog:completed';
      if (action === 'list-with-all') return 'catalog:all';
      return 'catalog';
    }
    if (story !== 'view-stream' || id === undefined) return 'catalog';
    if (action === 'view' || action === 'cancel') return `card:${id}`;
    if (action === 'program' || action === 'prog') return `program:${id}`;
    if (action === 'details') return `details:${id}`;
    if (action === 'enroll') return `enroll:${id}`;
    return 'catalog';
  }

  /**
   * Цель по коду бездействия: уход — карточка потока живой записи актора,
   * снятие — экран кандидата с потоком из прогресса записи. Идентификатору из
   * кода не доверяем: поток ищется доменом, отказ чтения — каталог.
   */
  private async inactivityGoal(
    action: string | undefined,
    id: string | undefined,
    actor: U7BotActor,
  ): Promise<StreamGoal> {
    if (id === undefined || !v.is(UuidSchema, id)) return 'catalog';
    if (action === 'drop-student' || action === 'drop-student-confirm') {
      const streamId = await this.activeStream.streamOf(actor, this.resolve);
      return streamId === undefined ? 'catalog' : `card:${streamId}`;
    }
    if (action === 'mark-abandoned' || action === 'mark-abandoned-confirm') {
      const streamId = await this.progressStream(id, actor);
      return streamId === undefined ? 'catalog' : `remove:${streamId}:${id}`;
    }
    return 'catalog';
  }

  /** Поток записи студента из кода; отказ чтения — `undefined`. */
  private async progressStream(
    studentId: string,
    actor: U7BotActor,
  ): Promise<string | undefined> {
    const res = await dispatchModuleUc(
      StreamModuleDef,
      GetStudentProgressUcDef.command({ studentId }),
      {
        resolve: this.resolve,
        caller: actor,
        telegramId: actor.user.view().telegramId,
        warn: this.activeStream.warnUc,
      },
    );
    if (!res.ok) {
      this.activeStream.warnRefusal(
        'запись по коду снятия: отказ чтения, открыт каталог',
        res.error.code,
      );
      return undefined;
    }
    const streamId = res.value.student.streamId;
    return typeof streamId === 'string' &&
      v.is(StreamCardScreenDef.params, { streamId })
      ? streamId
      : undefined;
  }

  /** Адрес экрана цели; id не по схеме экрана или цель неизвестна — каталог. */
  private address(goal: string): AddressJson {
    const [kind, first, second] = goal.split(':');
    if (kind === 'create' && first === undefined) {
      return this.codec.encode(StreamModulePickScreenDef.at({}));
    }
    if (kind === 'catalog') {
      if (first === 'completed' && second === undefined) {
        return this.codec.encode(
          StreamCatalogScreenDef.at({ completed: true }),
        );
      }
      if (first === 'all' && second === undefined) {
        return this.codec.encode(
          StreamCatalogScreenDef.at({ completed: true, archived: true }),
        );
      }
    }
    if (
      kind === 'card' &&
      first !== undefined &&
      v.is(StreamCardScreenDef.params, { streamId: first })
    ) {
      return this.codec.encode(StreamCardScreenDef.at({ streamId: first }));
    }
    if (
      kind === 'program' &&
      first !== undefined &&
      v.is(StreamProgramScreenDef.params, { streamId: first })
    ) {
      return this.codec.encode(StreamProgramScreenDef.at({ streamId: first }));
    }
    if (
      kind === 'details' &&
      first !== undefined &&
      v.is(StreamDetailsScreenDef.params, { streamId: first })
    ) {
      return this.codec.encode(StreamDetailsScreenDef.at({ streamId: first }));
    }
    if (
      kind === 'enroll' &&
      first !== undefined &&
      v.is(StreamEnrollScreenDef.params, { streamId: first })
    ) {
      return this.codec.encode(StreamEnrollScreenDef.at({ streamId: first }));
    }
    if (
      kind === 'remove' &&
      first !== undefined &&
      second !== undefined &&
      v.is(RemoveCandidateScreenDef.params, {
        streamId: first,
        studentId: second,
      })
    ) {
      return this.codec.encode(
        RemoveCandidateScreenDef.at({ streamId: first, studentId: second }),
      );
    }
    return this.codec.encode(StreamCatalogScreenDef.at({}));
  }
}
