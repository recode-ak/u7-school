import { describe, expect, mock, test } from 'bun:test';
import {
  MentorStreamsScreenDef,
  OpenSchoolUiSetDef,
  StreamStudentsScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import { MENTOR_BRIDGE_MENU_BUTTON } from './bridge.const';
import type { Handoff } from './bridge.types';
import { Handoffs } from './handoffs';
import { MentorBridgeController } from './mentor-bridge-controller';

// Мост-контроллер `mentor`: любой код `mentor:*` из прошлых сообщений
// менторинга ведёт на якорь `mentor:bridge:<цель>` (передача «в беседу» с
// адресом экрана-цели) либо делегатом на якорь моста `stream` (карточка,
// программа, детали потока и мастер создания). Кнопка меню «🛠️ Менторинг»
// несёт код прежнего списка потоков. Мост ничего не читает в домене и ничего
// не исполняет: подтверждения завершения, архива, запуска и снятия остаются
// на экранах беседы; права решает экран. Неизвестный или битый код — «Мои
// потоки»; id из кода — недоверенная строка: в адрес он попадает только по
// схеме экрана-цели. Что показывает экран — проверяют тесты экранов.
// Сквозные переходы — tests/e2e/mentor-bridge.e2e.test.ts.

const PEER = '1001';
const STREAM = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1';
const STUDENT = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0';
const PROJECT = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1';
const ANCHOR_PREFIX = 'mentor:bridge:';
const OLD_PREFIX = 'mentor:';

const codec = new AddressCodec(OpenSchoolUiSetDef);
const STREAMS = codec.encode(MentorStreamsScreenDef.at({}));
const streamsWith = (filter: 'completed' | 'archived' | 'all') =>
  codec.encode(MentorStreamsScreenDef.at({ filter }));
const studentsOf = (streamId: string) =>
  codec.encode(StreamStudentsScreenDef.at({ streamId }));
const studentsAllOf = (streamId: string) =>
  codec.encode(StreamStudentsScreenDef.at({ streamId, showLeft: true }));
const progressOf = (studentId: string) =>
  codec.encode(StudyProgressScreenDef.at({ studentId }));

const actor = userActor({
  uuid: '77777777-7777-4777-8777-777777777777',
  name: 'Алексей',
  telegramId: Number(PEER),
  roles: ['GUEST'],
});

/** Мост-контроллер над `appApi.dispatch`, который не должен вызываться: так его инициализирует uiApp. */
const make = (handoffs = new Handoffs()) => {
  const dispatch = mock(async (_module: unknown, command: { uc: string }) => {
    throw new Error(`мост не должен вызывать ${command.uc}`);
  });
  const controller: U7BotController = new MentorBridgeController(handoffs);
  controller.init({
    appApi: { dispatch },
    callers: { resolve: async () => actor },
  } as never);
  return { controller, dispatch, handoffs };
};

/**
 * Нажатие прежней кнопки по её полному коду `mentor:…` (контроллеру код
 * приходит без префикса — так его отдаёт uiApp): ответ-делегат; если он на
 * свой якорь — затем сам якорь и передача.
 */
const press = async (oldCode: string) => {
  const data = oldCode.slice(OLD_PREFIX.length);
  const { controller, handoffs, dispatch } = make();
  const first = await controller.handleCallback(data, actor, {});
  const path = first.delegate?.path ?? '';
  if (path.startsWith(ANCHOR_PREFIX)) {
    await controller.handleCallback(path.slice(OLD_PREFIX.length), actor, {});
  }
  return { path, handoff: handoffs.take(PEER), dispatch };
};

const toAddress = (address: AddressJson): Handoff => ({
  to: 'openSchool',
  address,
});

/** Строка таблицы: прежний код → путь якоря и экран-цель. */
type Row = readonly [title: string, code: string, goal: string, AddressJson];

describe('MentorBridgeController: имя', () => {
  test('контроллер называется mentor: под этим именем uiApp отдаёт ему коды прежних кнопок', () => {
    const { controller } = make();

    expect(controller.name).toBe('mentor');
  });
});

describe('MentorBridgeController: меню', () => {
  const user = (
    roles: ReadonlyArray<
      'GUEST' | 'SUBSCRIBER' | 'MENTOR' | 'AUTHOR' | 'ADMIN'
    >,
    schoolRoles: ReadonlyArray<'MENTOR' | 'ORGANIZER'> = [],
  ) =>
    userActor(
      {
        uuid: '88888888-8888-4888-8888-888888888888',
        name: 'Тест',
        telegramId: 123,
        roles: [...roles],
      },
      [...schoolRoles],
    );

  test('кнопка — «🛠️ Менторинг» с кодом прежнего списка потоков, priority 30', () => {
    expect(MENTOR_BRIDGE_MENU_BUTTON).toMatchObject({
      kind: 'callback',
      text: '🛠️ Менторинг',
      action: 'mentor:my-streams:list',
      priority: 30,
    });
  });

  test.each([
    ['ментор школы', user(['MENTOR'], ['MENTOR'])],
    ['админ', user(['ADMIN'])],
  ])(
    '%s: ровно одна кнопка «Менторинг», без чтений домена',
    async (_n, who) => {
      const { controller, dispatch } = make();

      expect(await controller.menuButtons(who)).toEqual([
        MENTOR_BRIDGE_MENU_BUTTON,
      ]);
      expect(dispatch).not.toHaveBeenCalled();
    },
  );

  test.each([
    ['роль MENTOR записи без списка школы — не ментор школы', user(['MENTOR'])],
    ['организатор школы без роли MENTOR', user(['GUEST'], ['ORGANIZER'])],
    ['гость', user(['GUEST'])],
    ['подписчик', user(['SUBSCRIBER'])],
  ])('%s: кнопки нет', async (_n, who) => {
    const { controller, dispatch } = make();

    expect(await controller.menuButtons(who)).toEqual([]);
    expect(dispatch).not.toHaveBeenCalled();
  });
});

describe('MentorBridgeController: коды прежних кнопок → якорь mentor', () => {
  const GOAL_STREAMS = `${ANCHOR_PREFIX}streams`;
  const TO_STREAMS = (title: string, code: string): Row => [
    title,
    code,
    GOAL_STREAMS,
    STREAMS,
  ];

  const ROWS: readonly Row[] = [
    // подменю и список потоков
    TO_STREAMS('подменю', 'mentor:submenu:start'),
    TO_STREAMS('любое действие подменю', 'mentor:submenu:другое'),
    TO_STREAMS('подменю без действия', 'mentor:submenu'),
    TO_STREAMS('список потоков', 'mentor:my-streams:list'),
    [
      'список с завершёнными',
      'mentor:my-streams:list:completed:1',
      `${ANCHOR_PREFIX}streams:completed`,
      streamsWith('completed'),
    ],
    [
      'список с архивом',
      'mentor:my-streams:list:archived:1',
      `${ANCHOR_PREFIX}streams:archived`,
      streamsWith('archived'),
    ],
    [
      'список с завершёнными и архивом',
      'mentor:my-streams:list:completed:1:archived:1',
      `${ANCHOR_PREFIX}streams:all`,
      streamsWith('all'),
    ],
    [
      'список с архивом и завершёнными (обратный порядок)',
      'mentor:my-streams:list:archived:1:completed:1',
      `${ANCHOR_PREFIX}streams:all`,
      streamsWith('all'),
    ],
    TO_STREAMS('действие списка не list', 'mentor:my-streams:другое'),
    TO_STREAMS('список без действия', 'mentor:my-streams'),

    // монитор студентов
    [
      'студенты потока',
      `mentor:monitor:students:${STREAM}`,
      `${ANCHOR_PREFIX}students:${STREAM}`,
      studentsOf(STREAM),
    ],
    [
      'студенты потока, с выбывшими',
      `mentor:monitor:students-all:${STREAM}`,
      `${ANCHOR_PREFIX}students-all:${STREAM}`,
      studentsAllOf(STREAM),
    ],
    [
      'карточка студента',
      `mentor:monitor:detail:${STUDENT}`,
      `${ANCHOR_PREFIX}progress:${STUDENT}`,
      progressOf(STUDENT),
    ],
    [
      'история шагов студента',
      `mentor:monitor:history:${STUDENT}`,
      `${ANCHOR_PREFIX}progress:${STUDENT}`,
      progressOf(STUDENT),
    ],
    [
      'снятие студента: выбор',
      `mentor:monitor:mark-abandoned:${STUDENT}`,
      `${ANCHOR_PREFIX}progress:${STUDENT}`,
      progressOf(STUDENT),
    ],
    [
      'снятие студента: подтверждение',
      `mentor:monitor:mark-abandoned-confirm:${STUDENT}`,
      `${ANCHOR_PREFIX}progress:${STUDENT}`,
      progressOf(STUDENT),
    ],
    [
      'итог студента: выбор исхода',
      `mentor:monitor:complete:${STUDENT}`,
      `${ANCHOR_PREFIX}progress:${STUDENT}`,
      progressOf(STUDENT),
    ],
    [
      'итог студента: подтверждение, исход из кода игнорируется',
      `mentor:monitor:complete-confirm:${STUDENT}:advanced`,
      `${ANCHOR_PREFIX}progress:${STUDENT}`,
      progressOf(STUDENT),
    ],
    [
      'итог студента: исполнение, исход из кода игнорируется',
      `mentor:monitor:complete-confirm-confirm:${STUDENT}:advanced`,
      `${ANCHOR_PREFIX}progress:${STUDENT}`,
      progressOf(STUDENT),
    ],
    TO_STREAMS(
      'монитор: неизвестное действие',
      `mentor:monitor:другое:${STREAM}`,
    ),
    TO_STREAMS('студенты без id', 'mentor:monitor:students'),
    TO_STREAMS('студенты, id не uuid', 'mentor:monitor:students:не-uuid'),
    TO_STREAMS(
      'лишний хвост у студентов',
      `mentor:monitor:students:${STREAM}:лишнее`,
    ),

    // карточка потока ментора (прежние сообщения со списком и карточкой)
    [
      'студенты с карточки потока',
      `mentor:view-stream-mentor:students:${STREAM}`,
      `${ANCHOR_PREFIX}students:${STREAM}`,
      studentsOf(STREAM),
    ],
    [
      'студент с карточки потока',
      `mentor:view-stream-mentor:student-detail:${STUDENT}`,
      `${ANCHOR_PREFIX}progress:${STUDENT}`,
      progressOf(STUDENT),
    ],
    TO_STREAMS('карточка потока без id', 'mentor:view-stream-mentor:view'),
    TO_STREAMS(
      'карточка потока, лишний хвост у действия',
      `mentor:view-stream-mentor:view:${STREAM}:лишнее`,
    ),
    TO_STREAMS(
      'неизвестное действие карточки',
      `mentor:view-stream-mentor:другое:${STREAM}`,
    ),

    // шаги старого мастера и всё неизвестное
    TO_STREAMS('шаг мастера: принять', 'mentor:create-stream:accept'),
    TO_STREAMS('шаг мастера: пропустить', 'mentor:create-stream:skip'),
    TO_STREAMS('шаг мастера: подтвердить', 'mentor:create-stream:confirm'),
    TO_STREAMS('шаг мастера: номер шага', 'mentor:create-stream:step:1'),
    TO_STREAMS('мастер без действия', 'mentor:create-stream'),
    TO_STREAMS('неизвестная сторис', 'mentor:ничего:не:значит'),
    TO_STREAMS('пустой код', 'mentor:'),
  ];

  for (const [title, code, goal, address] of ROWS) {
    test(`${title} (${code}) — «${goal}»: передача беседе на нужный экран, без чтений домена`, async () => {
      const { path, handoff, dispatch } = await press(code);

      expect(path).toBe(goal);
      expect(handoff).toEqual(toAddress(address));
      expect(dispatch).not.toHaveBeenCalled();
    });
  }

  /** Карточка, программа, детали и мастер ведут на якорь моста `stream`: своей передачи у `mentor` нет. */
  const TO_STREAM_BRIDGE: ReadonlyArray<readonly [string, string, string]> = [
    ...[
      'view',
      'complete',
      'complete-confirm',
      'archive',
      'archive-confirm',
    ].map(
      (action) =>
        [
          `${action}: карточка потока, завершение и архив не исполняются`,
          `mentor:view-stream-mentor:${action}:${STREAM}`,
          `stream:bridge:card:${STREAM}`,
        ] as const,
    ),
    [
      'запуск потока: карточка, запуск не исполняется',
      `mentor:activate-stream:activate:${STREAM}`,
      `stream:bridge:card:${STREAM}`,
    ],
    [
      'program: программа потока',
      `mentor:view-stream-mentor:program:${STREAM}`,
      `stream:bridge:program:${STREAM}`,
    ],
    [
      'prog: программа потока',
      `mentor:view-stream-mentor:prog:${STREAM}`,
      `stream:bridge:program:${STREAM}`,
    ],
    ...[
      `project:${PROJECT}`,
      `lesson:${PROJECT}`,
      `step:${PROJECT}:лишнее`,
      'root',
    ].map(
      (tail) =>
        [
          `prog с хвостом «${tail}»: хвост листания не переносится`,
          `mentor:view-stream-mentor:prog:${STREAM}:${tail}`,
          `stream:bridge:program:${STREAM}`,
        ] as const,
    ),
    [
      'details: детали потока',
      `mentor:view-stream-mentor:details:${STREAM}`,
      `stream:bridge:details:${STREAM}`,
    ],
    [
      '«➕ Создать поток» старого подменю: выбор модуля мастера',
      'mentor:create-stream:start',
      'stream:bridge:create',
    ],
  ];

  for (const [title, code, goal] of TO_STREAM_BRIDGE) {
    test(`${title} — делегат «${goal}», своей передачи нет, без чтений домена`, async () => {
      const { controller, handoffs, dispatch } = make();

      const response = await controller.handleCallback(
        code.slice(OLD_PREFIX.length),
        actor,
        {},
      );

      expect(response).toEqual({ delegate: { path: goal } });
      expect(handoffs.take(PEER)).toBeUndefined();
      expect(dispatch).not.toHaveBeenCalled();
    });
  }
});

describe('MentorBridgeController: якорь', () => {
  const ANCHORS: ReadonlyArray<readonly [string, string, AddressJson]> = [
    ['неизвестная цель — «Мои потоки»', 'bridge:school:hub:open', STREAMS],
    ['пустая цель — «Мои потоки»', 'bridge:', STREAMS],
    [
      'неизвестный фильтр — «Мои потоки» без фильтра',
      'bridge:streams:бред',
      STREAMS,
    ],
    [
      'лишний сегмент после фильтра — «Мои потоки»',
      'bridge:streams:completed:лишнее',
      STREAMS,
    ],
    ['студенты без id — «Мои потоки»', 'bridge:students', STREAMS],
    ['студенты, id не uuid — «Мои потоки»', 'bridge:students:не-uuid', STREAMS],
    [
      'студенты с выбывшими, id не uuid — «Мои потоки»',
      'bridge:students-all:не-uuid',
      STREAMS,
    ],
    ['прогресс без id — «Мои потоки»', 'bridge:progress', STREAMS],
    ['прогресс, id не uuid — «Мои потоки»', 'bridge:progress:не-uuid', STREAMS],
    [
      'лишний сегмент после id студентов — «Мои потоки»',
      `bridge:students:${STREAM}:лишнее`,
      STREAMS,
    ],
    [
      'лишний сегмент после id прогресса — «Мои потоки»',
      `bridge:progress:${STUDENT}:лишнее`,
      STREAMS,
    ],
  ];

  for (const [title, data, address] of ANCHORS) {
    test(`${title}: передача беседе на нужный экран; ответ пустой`, async () => {
      const handoffs = new Handoffs();
      const { controller, dispatch } = make(handoffs);

      const response = await controller.handleCallback(data, actor, {});

      expect(response).toEqual({});
      expect(handoffs.take(PEER)).toEqual(toAddress(address));
      expect(dispatch).not.toHaveBeenCalled();
    });
  }
});
