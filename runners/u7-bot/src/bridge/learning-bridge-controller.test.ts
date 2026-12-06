import { afterEach, describe, expect, mock, test } from 'bun:test';
import { type Logger, setGlobalLogger } from '@u7-scl/assembly';
import {
  GetActiveStudentUcDef,
  GetStudentInStreamUcDef,
  ListOwnStudentsUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import {
  OpenSchoolUiSetDef,
  StudyHubScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import type { Handoff } from './bridge.types';
import { Handoffs } from './handoffs';
import { LearningBridgeController } from './learning-bridge-controller';

// Мост-контроллер `learning`: любой код `learning:*` из прошлых сообщений
// учёбы ведёт на якорь `learning:bridge:<цель>` (передача «в беседу» с
// адресом экрана-цели) либо делегатом на якорь моста `stream` (карточка и
// программа живой записи). Кнопка меню «🎓 Моя учёба» несёт код прошлых
// сообщений `learning:hub:my-study`. Мост ничего не исполняет: вызовы UC —
// `listOwnStudents` (меню), `getActiveStudent` (nav-tree, уход) и
// `getStudentInStream` (прогресс: адрес общего экрана — запись студента, а код
// несёт поток; запись актора в потоке читает мост, больше он ничего не
// читает). Id из кода — недоверенная строка: в адрес он попадает только по
// схеме экрана-цели.
// Сквозные переходы — tests/e2e/learning-bridge.e2e.test.ts.

const PEER = '1001';
const STREAM = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1';
/** Поток живой записи актора — отличается от потока, на который указывает код. */
const OWN_STREAM = 'e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2';
const STUDENT = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0';
const STEP = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1';
const ANCHOR_PREFIX = 'learning:bridge:';
const REFUSAL_CODE = 'STUDENT_NOT_FOUND';
const ALLOWED_UCS = [
  'listOwnStudents',
  'getActiveStudent',
  'getStudentInStream',
];

const codec = new AddressCodec(OpenSchoolUiSetDef);
const HUB = codec.encode(StudyHubScreenDef.at({}));
const hubOf = (streamId: string) =>
  codec.encode(StudyHubScreenDef.at({ streamId }));
const progressOf = (studentId: string) =>
  codec.encode(StudyProgressScreenDef.at({ studentId }));

const actor = userActor({
  uuid: '77777777-7777-4777-8777-777777777777',
  name: 'Марина',
  telegramId: Number(PEER),
  roles: ['GUEST'],
});

/** Живая запись актора: поток записи, `none` — записи нет, `refused` — отказ UC. */
type Active = { readonly streamId: string } | 'none' | 'refused';
/** Свои записи актора для `listOwnStudents`: статусы записей либо отказ UC. */
type Own = readonly string[] | 'refused';

/**
 * Своя запись актора в потоке из кода (`getStudentInStream`): запись, `none` —
 * записи нет (ответ без `student`), `refused` — отказ UC.
 */
type InStream = { readonly studentId: string } | 'none' | 'refused';

type Reads = {
  readonly active?: Active;
  readonly own?: Own;
  readonly inStream?: InStream;
};

const refusal = {
  ok: false as const,
  error: { code: REFUSAL_CODE, kind: 'not_found' },
};

/** Мост-контроллер над подставным `appApi.dispatch`: так его инициализирует uiApp. */
const make = (reads: Reads = {}, handoffs = new Handoffs()) => {
  const { active = 'none', own = [], inStream = 'none' } = reads;
  const dispatch = mock(
    async (_module: unknown, command: { readonly uc: string }) => {
      if (command.uc === 'getActiveStudent') {
        if (active === 'refused') return refusal;
        if (active === 'none') return ok({});
        return ok({
          student: { uuid: STUDENT, streamId: active.streamId },
          stream: { uuid: active.streamId },
        });
      }
      if (command.uc === 'listOwnStudents') {
        if (own === 'refused') return refusal;
        return ok(
          own.map((status) => ({
            student: { uuid: STUDENT, streamId: STREAM, status },
            stream: { uuid: STREAM },
          })),
        );
      }
      if (command.uc === 'getStudentInStream') {
        if (inStream === 'refused') return refusal;
        if (inStream === 'none') return ok({});
        return ok({
          student: { uuid: inStream.studentId, streamId: STREAM },
        });
      }
      throw new Error(`мост не должен вызывать ${command.uc}`);
    },
  );
  const controller: U7BotController = new LearningBridgeController(handoffs);
  controller.init({
    appApi: { dispatch },
    callers: { resolve: async () => actor },
  } as never);
  return { controller, dispatch, handoffs };
};

/** UC, которые вызвал мост, в порядке вызова. */
const calledUcs = (dispatch: ReturnType<typeof make>['dispatch']) =>
  dispatch.mock.calls.map(([, command]) => command.uc);

/**
 * Нажатие кода прежней кнопки (без префикса контроллера — так его отдаёт
 * uiApp): ответ-делегат; если он на свой якорь — затем сам якорь и передача.
 */
const press = async (data: string, reads: Reads = {}) => {
  const { controller, handoffs, dispatch } = make(reads);
  const first = await controller.handleCallback(data, actor, {});
  const path = first.delegate?.path ?? '';
  if (path.startsWith(ANCHOR_PREFIX)) {
    await controller.handleCallback(path.slice('learning:'.length), actor, {});
  }
  return { path, handoff: handoffs.take(PEER), dispatch };
};

const toAddress = (address: AddressJson): Handoff => ({
  to: 'openSchool',
  address,
});

describe('LearningBridgeController: меню', () => {
  /** Кнопка хаба учёбы: прежние текст, приоритет и описание; код — код прошлых сообщений меню. */
  const STUDY_BUTTON = {
    kind: 'callback' as const,
    text: '🎓 Моя учёба',
    action: 'learning:hub:my-study',
    priority: 20,
    description: '🎓 Моя учёба — доступ к твоим учебным материалам',
  };

  test.each([
    ['учится', ['active']],
    ['только зачислен', ['enrolled']],
    ['окончил (исход «пройден»)', ['advanced']],
    ['окончил («пройден, но не освоен»)', ['not_advanced']],
    ['окончил («не пройден»)', ['unfinished']],
    ['ушёл', ['abandoned']],
    ['записей несколько: ушёл и окончил', ['abandoned', 'advanced']],
  ])(
    'студент (%s): одна кнопка «🎓 Моя учёба» с прежними текстом, priority 20 и описанием',
    async (_name, own) => {
      const { controller } = make({ own });

      expect(await controller.menuButtons(actor)).toEqual([STUDY_BUTTON]);
    },
  );

  test('записей нет (гость, не студент): кнопки нет', async () => {
    const { controller } = make({ own: [] });

    expect(await controller.menuButtons(actor)).toEqual([]);
  });

  test('отказ listOwnStudents — бросок с кодом ошибки: меню скроет кнопку и запишет warn', async () => {
    const { controller } = make({ own: 'refused' });

    await expect(controller.menuButtons(actor)).rejects.toThrow(REFUSAL_CODE);
  });

  test('проверка — один вызов listOwnStudents модуля stream от актора со входом {}', async () => {
    const { controller, dispatch } = make({ own: ['active'] });

    await controller.menuButtons(actor);

    expect(dispatch).toHaveBeenCalledTimes(1);
    const [module, command, caller] = dispatch.mock.calls[0] as unknown as [
      unknown,
      unknown,
      { subject(): { uuid: string } },
    ];
    expect(module).toBe(StreamModuleDef);
    expect(command).toEqual(ListOwnStudentsUcDef.command({}));
    expect(caller.subject().uuid).toBe(actor.user.uuid);
  });
});

describe('LearningBridgeController: коды прежних кнопок → якорь', () => {
  const TO_HUB: ReadonlyArray<readonly [string, string]> = [
    ['«Продолжить» — хаб в одно нажатие', 'step-view:my-study:continue'],
    ['неизвестная сторис', 'ничего:не:значит'],
    ['хаб с другим действием', 'hub:другое'],
    ['уход с лишним сегментом', `hub:my-study:leave:лишнее`],
    ['пустой хвост', 'hub'],
    ['пустой хвост с двоеточием', 'hub:'],
    ['пустой код', ''],
    ['«Выполнено», id потока не uuid', `step-view:complete:не-uuid:${STEP}`],
    ['листание, id потока не uuid', 'step-view:my-study:view:не-uuid:3'],
    ['прогресс, id потока не uuid', 'progress:progress:не-uuid'],
    ['прогресс без id', 'progress:progress'],
  ];

  for (const [title, data] of TO_HUB) {
    test(`${title} — хаб без параметров, без чтений домена`, async () => {
      const { path, handoff, dispatch } = await press(data);

      expect(path).toBe(`${ANCHOR_PREFIX}hub`);
      expect(handoff).toEqual(toAddress(HUB));
      expect(dispatch).not.toHaveBeenCalled();
    });
  }

  const TO_STREAM_HUB: ReadonlyArray<readonly [string, string]> = [
    ['«Выполнено»: шаг не отмечается', `step-view:complete:${STREAM}:${STEP}`],
    ['листание по индексу', `step-view:my-study:view:${STREAM}:3`],
  ];

  for (const [title, data] of TO_STREAM_HUB) {
    test(`${title} — хаб потока из кода, без чтений домена`, async () => {
      const { path, handoff, dispatch } = await press(data);

      expect(path).toBe(`${ANCHOR_PREFIX}hub:${STREAM}`);
      expect(handoff).toEqual(toAddress(hubOf(STREAM)));
      expect(dispatch).not.toHaveBeenCalled();
    });
  }
});

describe('LearningBridgeController: прогресс — запись актора в потоке из кода', () => {
  const CODE = `progress:progress:${STREAM}`;

  test('поток из кода, запись актора есть: общий экран прогресса этой записи — id записи из ответа домена, а не из кода', async () => {
    const { path, handoff } = await press(CODE, {
      inStream: { studentId: STUDENT },
    });

    expect(path).toBe(`${ANCHOR_PREFIX}progress:${STUDENT}`);
    expect(handoff).toEqual(toAddress(progressOf(STUDENT)));
  });

  test('запись ищется getStudentInStream модуля stream от актора со входом { streamId из кода }; других чтений нет', async () => {
    const { dispatch } = await press(CODE, {
      inStream: { studentId: STUDENT },
    });

    expect(calledUcs(dispatch)).toEqual(['getStudentInStream']);
    const [module, command, caller] = dispatch.mock.calls[0] as unknown as [
      unknown,
      unknown,
      { subject(): { uuid: string } },
    ];
    expect(module).toBe(StreamModuleDef);
    expect(command).toEqual(
      GetStudentInStreamUcDef.command({ streamId: STREAM }),
    );
    expect(caller.subject().uuid).toBe(actor.user.uuid);
  });

  test('записи актора в потоке нет (гость старой кнопки): хаб — «не записан», а не отказ экрана', async () => {
    const { path, handoff } = await press(CODE, { inStream: 'none' });

    expect(path).toBe(`${ANCHOR_PREFIX}hub`);
    expect(handoff).toEqual(toAddress(HUB));
  });

  describe('отказ чтения — warn', () => {
    const warns: Array<[string, string, Record<string, unknown> | undefined]> =
      [];
    const logger: Logger = {
      debug() {},
      info() {},
      warn(source, message, meta) {
        warns.push([source, message, meta]);
      },
      error() {},
      setLogLevel() {},
      getLogLevel: () => 0,
      setSourceLevel() {},
    };

    afterEach(() => {
      warns.length = 0;
      setGlobalLogger(undefined as unknown as Logger);
    });

    test('отказ getStudentInStream — хаб и warn только с кодом отказа, без идентификаторов потока, записи и человека (ERR-07)', async () => {
      setGlobalLogger(logger);

      const { handoff } = await press(CODE, { inStream: 'refused' });

      expect(handoff).toEqual(toAddress(HUB));
      const refusals = warns.filter(
        ([, , meta]) => meta?.code === REFUSAL_CODE,
      );
      expect(refusals).toHaveLength(1);
      expect(refusals[0]?.[2]).toEqual({ code: REFUSAL_CODE });
      const dump = JSON.stringify(warns);
      expect(dump).not.toContain(STREAM);
      expect(dump).not.toContain(STUDENT);
      expect(dump).not.toContain(actor.user.uuid);
      expect(dump).not.toContain(PEER);
    });
  });

  test('id записи из ответа не uuid: хаб — строка домена в адрес проходит только по схеме экрана', async () => {
    const { path, handoff } = await press(CODE, {
      inStream: { studentId: 'не-uuid' },
    });

    expect(path).toBe(`${ANCHOR_PREFIX}hub`);
    expect(handoff).toEqual(toAddress(HUB));
  });
});

describe('LearningBridgeController: живая запись — программа и уход', () => {
  const NAV_CODES = [
    'nav-tree:root',
    'nav-tree:my-study:lessons',
    `nav-tree:nav-tree:step:${STEP}`,
    'nav-tree:my-study:project:1',
  ];
  const LEAVE_CODES = ['hub:my-study:leave-confirm', 'hub:my-study:leave'];

  for (const data of NAV_CODES) {
    test(`${data}: делегат на программу потока живой записи — поток из записи, а не из кода`, async () => {
      const { path, dispatch } = await press(data, {
        active: { streamId: OWN_STREAM },
      });

      expect(path).toBe(`stream:bridge:program:${OWN_STREAM}`);
      expect(calledUcs(dispatch)).toEqual(['getActiveStudent']);
    });
  }

  for (const data of LEAVE_CODES) {
    test(`${data}: делегат на карточку потока живой записи — поток из записи; запись не снимается`, async () => {
      const { path } = await press(data, { active: { streamId: OWN_STREAM } });

      expect(path).toBe(`stream:bridge:card:${OWN_STREAM}`);
    });
  }

  // Отказ чтения записи не зависит от вида кода: программа — один nav-tree, уход — один код leave.
  for (const data of [NAV_CODES[0] ?? '', LEAVE_CODES[0] ?? '']) {
    test(`${data}: живой записи нет — хаб`, async () => {
      const { path, handoff } = await press(data, { active: 'none' });

      expect(path).toBe(`${ANCHOR_PREFIX}hub`);
      expect(handoff).toEqual(toAddress(HUB));
    });

    test(`${data}: отказ чтения записи — хаб, без броска`, async () => {
      const { path, handoff } = await press(data, { active: 'refused' });

      expect(path).toBe(`${ANCHOR_PREFIX}hub`);
      expect(handoff).toEqual(toAddress(HUB));
    });

    test(`${data}: поток записи не uuid — хаб`, async () => {
      const { path, handoff } = await press(data, {
        active: { streamId: 'не-uuid' },
      });

      expect(path).toBe(`${ANCHOR_PREFIX}hub`);
      expect(handoff).toEqual(toAddress(HUB));
    });
  }

  test('запись ищется getActiveStudent модуля stream от актора со входом { userId актора }', async () => {
    const { dispatch } = await press(NAV_CODES[0] ?? '', {
      active: { streamId: OWN_STREAM },
    });

    expect(dispatch).toHaveBeenCalledTimes(1);
    const [module, command, caller] = dispatch.mock.calls[0] as unknown as [
      unknown,
      unknown,
      { subject(): { uuid: string } },
    ];
    expect(module).toBe(StreamModuleDef);
    expect(command).toEqual(
      GetActiveStudentUcDef.command({ userId: actor.user.uuid }),
    );
    expect(caller.subject().uuid).toBe(actor.user.uuid);
  });

  describe('отказ чтения', () => {
    const warns: Array<[string, string, Record<string, unknown> | undefined]> =
      [];
    const logger: Logger = {
      debug() {},
      info() {},
      warn(source, message, meta) {
        warns.push([source, message, meta]);
      },
      error() {},
      setLogLevel() {},
      getLogLevel: () => 0,
      setSourceLevel() {},
    };

    afterEach(() => {
      warns.length = 0;
      setGlobalLogger(undefined as unknown as Logger);
    });

    /** Warn-ы с кодом отказа чтения: посторонний warn отказа не подтверждает. */
    const refusals = () =>
      warns.filter(([, , meta]) => meta?.code === REFUSAL_CODE);

    test('отказ getActiveStudent — хаб и warn с кодом отказа, без идентификаторов (ERR-07)', async () => {
      setGlobalLogger(logger);

      const { handoff } = await press(NAV_CODES[1] ?? '', {
        active: 'refused',
      });

      expect(handoff).toEqual(toAddress(HUB));
      expect(refusals()).toHaveLength(1);
      expect(refusals()[0]?.[2]).toEqual({ code: REFUSAL_CODE });
      const dump = JSON.stringify(warns);
      expect(dump).not.toContain(STUDENT);
      expect(dump).not.toContain(OWN_STREAM);
      expect(dump).not.toContain(actor.user.uuid);
      expect(dump).not.toContain(PEER);
    });

    test('поток записи не uuid — хаб: недоверенный вход не отказ чтения, warn отказа нет', async () => {
      setGlobalLogger(logger);

      const { handoff } = await press(LEAVE_CODES[0] ?? '', {
        active: { streamId: 'не-uuid' },
      });

      expect(handoff).toEqual(toAddress(HUB));
      expect(refusals()).toEqual([]);
    });
  });
});

describe('LearningBridgeController: якорь', () => {
  const ANCHORS: ReadonlyArray<readonly [string, string, AddressJson]> = [
    ['хаб', 'bridge:hub', HUB],
    ['хаб потока', `bridge:hub:${STREAM}`, hubOf(STREAM)],
    ['прогресс записи', `bridge:progress:${STUDENT}`, progressOf(STUDENT)],
    ['неизвестная цель — хаб', 'bridge:school:hub:open', HUB],
    ['пустая цель — хаб', 'bridge:', HUB],
    ['хаб, id не uuid — хаб без параметров', 'bridge:hub:не-uuid', HUB],
    ['прогресс, id не uuid — хаб', 'bridge:progress:не-uuid', HUB],
    ['прогресс без id — хаб', 'bridge:progress', HUB],
    [
      'лишние сегменты после id хаба — хаб без параметров',
      `bridge:hub:${STREAM}:лишнее`,
      HUB,
    ],
    [
      'лишние сегменты после id прогресса — хаб',
      `bridge:progress:${STUDENT}:лишнее`,
      HUB,
    ],
  ];

  for (const [title, data, address] of ANCHORS) {
    test(`${title}: передача беседе на нужный экран; ответ пустой`, async () => {
      const handoffs = new Handoffs();
      const { controller, dispatch } = make({}, handoffs);

      const response = await controller.handleCallback(data, actor, {});

      expect(response).toEqual({});
      expect(handoffs.take(PEER)).toEqual(toAddress(address));
      expect(dispatch).not.toHaveBeenCalled();
    });
  }
});

describe('LearningBridgeController: мост ничего не исполняет', () => {
  const CODES = [
    'hub:my-study',
    'hub:my-study:leave-confirm',
    'hub:my-study:leave',
    'step-view:my-study:continue',
    `step-view:complete:${STREAM}:${STEP}`,
    `step-view:my-study:view:${STREAM}:3`,
    'nav-tree:root',
    'nav-tree:my-study:lessons',
    `nav-tree:nav-tree:lesson:${STEP}`,
    `progress:progress:${STREAM}`,
    'ничего:не:значит',
    '',
  ];

  test('все коды таблицы: вызваны только чтения listOwnStudents, getActiveStudent и getStudentInStream', async () => {
    const called: string[] = [];
    for (const data of CODES) {
      const { dispatch } = await press(data, {
        active: { streamId: OWN_STREAM },
        inStream: { studentId: STUDENT },
      });
      called.push(...calledUcs(dispatch));
    }

    expect(called.length).toBeGreaterThan(0);
    expect(called.filter((uc) => !ALLOWED_UCS.includes(uc))).toEqual([]);
  });
});
