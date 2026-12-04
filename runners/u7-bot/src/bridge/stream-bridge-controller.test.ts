import { afterEach, describe, expect, mock, test } from 'bun:test';
import { type Logger, setGlobalLogger } from '@u7-scl/assembly';
import {
  GetActiveStudentUcDef,
  GetStudentProgressUcDef,
  ListOwnStudentsUcDef,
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
  StudyHubScreenDef,
} from '@u7-scl/ui';
import { ok } from 'dmg-core';
import { AddressCodec, type AddressJson } from 'dmg-ui';
import type { U7BotController } from '../core/u7-bot-controller';
import { userActor } from '../core/user-actor.test-kit';
import { STREAM_CODES } from './bridge.codes';
import type { Handoff } from './bridge.types';
import { Handoffs } from './handoffs';
import { StreamBridgeController } from './stream-bridge-controller';

// Мост-контроллер `stream`: любой код `stream:*` из прошлых сообщений ведёт на
// якорь `stream:bridge:<цель>`, на якоре — передача «в беседу» с адресом
// экрана-цели; коды монитора идут в `mentor` без якоря. Мост ничего не
// исполняет — только открывает экран и читает: вызовы UC по кодам —
// `getActiveStudent` и `getStudentProgress`, нужные, чтобы найти экран по
// идентификатору записи; кнопка меню «🎓 Моя учёба» (временно здесь до моста
// `learning`) читает `listOwnStudents`: есть хотя бы одна запись любого
// статуса — кнопка есть. Id из кода — недоверенная строка: в адрес он попадает
// только по схеме экрана-цели. Сквозные переходы —
// tests/e2e/streams-bridge.e2e.test.ts.

const PEER = '1001';
const STREAM = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1';
/** Поток живой записи актора — отличается от потока, на который указывает код. */
const OWN_STREAM = 'e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2';
/** Запись студента из кода кнопки. */
const STUDENT = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0';
const PROJECT = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1';
const ANCHOR_PREFIX = 'stream:bridge:';
const REFUSAL_CODE = 'STUDENT_NOT_FOUND';
/** Сообщение моста об отказе чтения записи при снятии. */
const REFUSAL = 'запись по коду снятия: отказ чтения, открыт каталог';
const ALLOWED_UCS = ['getActiveStudent', 'getStudentProgress'];

const codec = new AddressCodec(OpenSchoolUiSetDef);
const CATALOG = codec.encode(StreamCatalogScreenDef.at({}));
const catalogWith = (flags: { completed?: true; archived?: true }) =>
  codec.encode(StreamCatalogScreenDef.at(flags));
const cardAddress = (streamId: string) =>
  codec.encode(StreamCardScreenDef.at({ streamId }));
const programAddress = (streamId: string) =>
  codec.encode(StreamProgramScreenDef.at({ streamId }));
const detailsAddress = (streamId: string) =>
  codec.encode(StreamDetailsScreenDef.at({ streamId }));
const enrollAddress = (streamId: string) =>
  codec.encode(StreamEnrollScreenDef.at({ streamId }));
const CREATE = codec.encode(StreamModulePickScreenDef.at({}));
const removeAddress = (streamId: string, studentId: string) =>
  codec.encode(RemoveCandidateScreenDef.at({ streamId, studentId }));
const STUDY_HUB = codec.encode(StudyHubScreenDef.at({}));

const actor = userActor({
  uuid: '77777777-7777-4777-8777-777777777777',
  name: 'Марина',
  telegramId: Number(PEER),
  roles: ['GUEST'],
});

/** Живая запись актора: поток записи, `none` — записи нет, `refused` — отказ UC. */
type Active = { readonly streamId: string } | 'none' | 'refused';
/** Запись по `studentId`: её поток либо отказ UC. */
type Progress = { readonly streamId: string } | 'refused';

/** Свои записи актора для `listOwnStudents`: статусы записей либо отказ UC. */
type Own = readonly string[] | 'refused';

type Reads = {
  readonly active?: Active;
  readonly progress?: Progress;
  readonly own?: Own;
};

const refusal = {
  ok: false as const,
  error: { code: REFUSAL_CODE, kind: 'not_found' },
};

/** Мост-контроллер над подставным `appApi.dispatch`: так его инициализирует uiApp. */
const make = (reads: Reads = {}, handoffs = new Handoffs()) => {
  const { active = 'none', progress = 'refused', own = [] } = reads;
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
      if (command.uc === 'getStudentProgress') {
        if (progress === 'refused') return refusal;
        return ok({ student: { uuid: STUDENT, streamId: progress.streamId } });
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
      throw new Error(`мост не должен вызывать ${command.uc}`);
    },
  );
  const controller: U7BotController = new StreamBridgeController(handoffs);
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
 * uiApp): ответ-делегат на якорь, затем сам якорь — и передача собеседника.
 */
const press = async (data: string, reads: Reads = {}) => {
  const { controller, handoffs, dispatch } = make(reads);
  const first = await controller.handleCallback(data, actor, {});
  const path = first.delegate?.path ?? '';
  const anchor = path.startsWith(ANCHOR_PREFIX)
    ? await controller.handleCallback(path.slice('stream:'.length), actor, {})
    : undefined;
  return { path, anchor, handoff: handoffs.take(PEER), dispatch };
};

const toAddress = (address: AddressJson): Handoff => ({
  to: 'openSchool',
  address,
});

describe('StreamBridgeController: меню', () => {
  /** Прежняя кнопка хаба учёбы: текст, приоритет между «Курсами» и «Отзывами», описание; код — формат моста. */
  const STUDY_BUTTON = {
    kind: 'callback' as const,
    text: '🎓 Моя учёба',
    action: 'stream:study:open',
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

  test('код прошлых сообщений строится прежним форматом: карточка', () => {
    expect(STREAM_CODES.card(STREAM)).toBe(`stream:view-stream:view:${STREAM}`);
  });

  test('код кнопки «➕ Создать поток» подменю — формат моста, не старой сторис', () => {
    expect(STREAM_CODES.create).toBe('stream:create-stream:start');
  });
});

describe('StreamBridgeController: коды прежних кнопок', () => {
  const TARGETS: ReadonlyArray<readonly [string, string, AddressJson]> = [
    ['каталог', 'catalog:list', CATALOG],
    [
      'каталог с завершёнными',
      'catalog:list-with-completed',
      catalogWith({ completed: true }),
    ],
    [
      'каталог со всеми потоками',
      'catalog:list-with-all',
      catalogWith({ completed: true, archived: true }),
    ],
    ['неизвестное действие каталога — каталог', 'catalog:что-то', CATALOG],
    ['каталог без действия — каталог', 'catalog', CATALOG],
    ['карточка потока', `view-stream:view:${STREAM}`, cardAddress(STREAM)],
    [
      'программа потока',
      `view-stream:program:${STREAM}`,
      programAddress(STREAM),
    ],
    [
      'листание программы — верхний уровень, хвост не переносится',
      `view-stream:prog:${STREAM}`,
      programAddress(STREAM),
    ],
    [
      'проект программы — верхний уровень программы потока',
      `view-stream:prog:${STREAM}:project:${PROJECT}`,
      programAddress(STREAM),
    ],
    [
      'урок программы — верхний уровень программы потока',
      `view-stream:prog:${STREAM}:lesson:${PROJECT}`,
      programAddress(STREAM),
    ],
    [
      'шаг программы — верхний уровень программы потока',
      `view-stream:prog:${STREAM}:step:${PROJECT}:лишнее`,
      programAddress(STREAM),
    ],
    ['детали потока', `view-stream:details:${STREAM}`, detailsAddress(STREAM)],
    [
      'запись — экран записи с нулевым счётчиком попыток',
      `view-stream:enroll:${STREAM}`,
      enrollAddress(STREAM),
    ],
    [
      'отмена записи — назад к карточке, а не к экрану записи',
      `view-stream:cancel:${STREAM}`,
      cardAddress(STREAM),
    ],
    ['«Моя учёба» из меню — хаб учёбы без параметров', 'study:open', STUDY_HUB],
    [
      'мастер создания потока (кнопка подменю) — выбор модуля',
      'create-stream:start',
      CREATE,
    ],
    [
      'сегменты после id игнорируются',
      `view-stream:view:${STREAM}:3:лишнее`,
      cardAddress(STREAM),
    ],
  ];

  for (const [title, data, address] of TARGETS) {
    test(`${title}: код делегируется на якорь, на якоре — передача на экран-цель`, async () => {
      const { path, anchor, handoff } = await press(data);

      expect(path.startsWith(ANCHOR_PREFIX)).toBe(true);
      expect(anchor).toEqual({});
      expect(handoff).toEqual(toAddress(address));
    });
  }

  const TO_CATALOG: ReadonlyArray<readonly [string, string]> = [
    ['пустой код', ''],
    ['неизвестная история', 'ничего:не:значит'],
    ['код чужого контроллера', 'school:hub:open'],
    ['история без действия', 'view-stream'],
    ['история с пустым действием', 'view-stream:'],
    ['неизвестное действие карточки', `view-stream:что-то:${STREAM}`],
    ['карточка без id', 'view-stream:view'],
    ['карточка с пустым id', 'view-stream:view:'],
    ['карточка, id не uuid', 'view-stream:view:не-uuid'],
    ['карточка, uuid с лишним знаком', `view-stream:view:${STREAM}x`],
    ['программа, id не uuid', 'view-stream:program:не-uuid'],
    ['листание программы, id не uuid', 'view-stream:prog:не-uuid:project:1'],
    ['детали, id не uuid', 'view-stream:details:не-uuid'],
    ['запись, id не uuid', 'view-stream:enroll:не-uuid'],
    ['отмена записи, id не uuid', 'view-stream:cancel:не-uuid'],
    ['студенты потока, id не uuid', 'view-stream:students:не-uuid'],
    ['карточка студента, id не uuid', 'view-stream:student-detail:не-uuid'],
    ['неизвестное действие бездействия', `inactivity:что-то:${STUDENT}`],
    ['уход студента, id не uuid', 'inactivity:drop-student:не-uuid'],
    [
      'подтверждение ухода студента, id не uuid',
      'inactivity:drop-student-confirm:не-uuid',
    ],
    ['снятие студента, id не uuid', 'inactivity:mark-abandoned:не-uuid'],
    [
      'подтверждение снятия студента, id не uuid',
      'inactivity:mark-abandoned-confirm:не-uuid',
    ],
  ];

  for (const [title, data] of TO_CATALOG) {
    test(`${title} — каталог, без броска и без чтений домена`, async () => {
      const { handoff, dispatch } = await press(data);

      expect(handoff).toEqual(toAddress(CATALOG));
      expect(dispatch).not.toHaveBeenCalled();
    });
  }
});

describe('StreamBridgeController: «Моя учёба» из меню', () => {
  test('код кнопки идёт на якорь stream:bridge:study, без чтений домена', async () => {
    const { path, dispatch } = await press('study:open');

    expect(path).toBe('stream:bridge:study');
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('код с лишними сегментами остаётся «Моей учёбой» — параметров у хаба из меню нет', async () => {
    const { path, handoff } = await press(`study:open:${STREAM}`);

    expect(path).toBe('stream:bridge:study');
    expect(handoff).toEqual(toAddress(STUDY_HUB));
  });

  test('прямой якорь с целью study — передача на хаб учёбы', async () => {
    const handoffs = new Handoffs();
    const { controller } = make({}, handoffs);

    await controller.handleCallback('bridge:study', actor, {});

    expect(handoffs.take(PEER)).toEqual(toAddress(STUDY_HUB));
  });
});

describe('StreamBridgeController: мастер создания потока', () => {
  test('код подменю идёт на якорь stream:bridge:create, без чтений домена', async () => {
    const { path, dispatch } = await press('create-stream:start');

    expect(path).toBe('stream:bridge:create');
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('код с лишним id (create-stream:start:<id>) на мастер не ведёт — каталог', async () => {
    const { path } = await press(`create-stream:start:${STREAM}`);

    expect(path).toBe('stream:bridge:catalog');
  });
});

describe('StreamBridgeController: «Студенты» и карточка студента — монитор mentor', () => {
  test('students: делегат сразу на mentor:monitor:students:<id>, якоря и передачи нет', async () => {
    const { controller, handoffs, dispatch } = make();

    const response = await controller.handleCallback(
      `view-stream:students:${STREAM}`,
      actor,
      {},
    );

    expect(response).toEqual({
      delegate: { path: `mentor:monitor:students:${STREAM}` },
    });
    expect(handoffs.take(PEER)).toBeUndefined();
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('student-detail: делегат сразу на mentor:monitor:detail:<studentId>', async () => {
    const { controller, handoffs, dispatch } = make();

    const response = await controller.handleCallback(
      `view-stream:student-detail:${STUDENT}`,
      actor,
      {},
    );

    expect(response).toEqual({
      delegate: { path: `mentor:monitor:detail:${STUDENT}` },
    });
    expect(handoffs.take(PEER)).toBeUndefined();
    expect(dispatch).not.toHaveBeenCalled();
  });
});

describe('StreamBridgeController: бездействие — экран ищется доменом, id кода не доверяем', () => {
  const DROP_CODES = [
    `inactivity:drop-student:${STUDENT}`,
    `inactivity:drop-student-confirm:${STUDENT}`,
  ];
  const REMOVE_CODES = [
    `inactivity:mark-abandoned:${STUDENT}`,
    `inactivity:mark-abandoned-confirm:${STUDENT}`,
  ];

  for (const data of DROP_CODES) {
    test(`${data.split(':')[1]}: карточка потока живой записи актора — потока из записи, а не из кода`, async () => {
      const { handoff } = await press(data, {
        active: { streamId: OWN_STREAM },
      });

      expect(handoff).toEqual(toAddress(cardAddress(OWN_STREAM)));
    });

    test(`${data.split(':')[1]}: живой записи нет — каталог`, async () => {
      const { handoff } = await press(data, { active: 'none' });

      expect(handoff).toEqual(toAddress(CATALOG));
    });

    test(`${data.split(':')[1]}: отказ чтения записи — каталог, без броска`, async () => {
      const { handoff } = await press(data, { active: 'refused' });

      expect(handoff).toEqual(toAddress(CATALOG));
    });
  }

  test('уход: запись ищется getActiveStudent модуля stream от актора со входом { userId актора }', async () => {
    const { dispatch } = await press(DROP_CODES[0] ?? '', {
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

  for (const data of REMOVE_CODES) {
    test(`${data.split(':')[1]}: экран кандидата на снятие — поток записи из прогресса, запись из кода`, async () => {
      const { handoff } = await press(data, { progress: { streamId: STREAM } });

      expect(handoff).toEqual(toAddress(removeAddress(STREAM, STUDENT)));
    });
  }

  test('снятие: запись ищется getStudentProgress модуля stream от актора со входом { studentId }', async () => {
    const { dispatch } = await press(REMOVE_CODES[0] ?? '', {
      progress: { streamId: STREAM },
    });

    expect(dispatch).toHaveBeenCalledTimes(1);
    const [module, command, caller] = dispatch.mock.calls[0] as unknown as [
      unknown,
      unknown,
      { subject(): { uuid: string } },
    ];
    expect(module).toBe(StreamModuleDef);
    expect(command).toEqual(
      GetStudentProgressUcDef.command({ studentId: STUDENT }),
    );
    expect(caller.subject().uuid).toBe(actor.user.uuid);
  });

  describe('отказ чтения при снятии', () => {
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

    /** Отказы чтения в журнале моста: посторонний warn отказа не подтверждает. */
    const refusals = () =>
      warns.filter(
        ([source, message]) =>
          source === 'stream-bridge' && message === REFUSAL,
      );

    test('отказ getStudentProgress — каталог и warn отказа без идентификаторов записи и потока (ERR-07)', async () => {
      setGlobalLogger(logger);

      const { handoff } = await press(REMOVE_CODES[0] ?? '', {
        progress: 'refused',
      });

      expect(handoff).toEqual(toAddress(CATALOG));
      expect(refusals()).toEqual([
        ['stream-bridge', REFUSAL, { code: REFUSAL_CODE }],
      ]);
      const dump = JSON.stringify(warns);
      expect(dump).not.toContain(STUDENT);
      expect(dump).not.toContain(STREAM);
      expect(dump).not.toContain(actor.user.uuid);
      expect(dump).not.toContain(PEER);
    });

    test('поток записи не uuid — каталог: недоверенный вход не отказ чтения, warn отказа нет', async () => {
      setGlobalLogger(logger);

      const { handoff } = await press(REMOVE_CODES[1] ?? '', {
        progress: { streamId: 'не-uuid' },
      });

      expect(handoff).toEqual(toAddress(CATALOG));
      expect(refusals()).toEqual([]);
      expect(JSON.stringify(warns)).not.toContain(STUDENT);
    });
  });
});

describe('StreamBridgeController: мост ничего не исполняет', () => {
  const CODES = [
    `view-stream:enroll:${STREAM}`,
    `view-stream:cancel:${STREAM}`,
    `view-stream:view:${STREAM}`,
    `inactivity:drop-student:${STUDENT}`,
    `inactivity:drop-student-confirm:${STUDENT}`,
    `inactivity:mark-abandoned:${STUDENT}`,
    `inactivity:mark-abandoned-confirm:${STUDENT}`,
    `view-stream:students:${STREAM}`,
    `view-stream:student-detail:${STUDENT}`,
  ];

  test('подтверждающие и действующие коды: вызваны только чтения getActiveStudent и getStudentProgress', async () => {
    const called: string[] = [];
    for (const data of CODES) {
      const { dispatch } = await press(data, {
        active: { streamId: OWN_STREAM },
        progress: { streamId: STREAM },
      });
      called.push(...calledUcs(dispatch));
    }

    expect(called.length).toBeGreaterThan(0);
    expect(called.filter((uc) => !ALLOWED_UCS.includes(uc))).toEqual([]);
  });
});

describe('StreamBridgeController: якорь', () => {
  test('якорь с неизвестной целью — каталог: чужой контроллер или сторис подставить нельзя', async () => {
    const handoffs = new Handoffs();
    const { controller } = make({}, handoffs);

    const response = await controller.handleCallback(
      'bridge:school:hub:open',
      actor,
      {},
    );

    expect(response).toEqual({});
    expect(handoffs.take(PEER)).toEqual(toAddress(CATALOG));
  });

  test('прямой якорь с id не по схеме — каталог: защита не зависит от разбора первого шага', async () => {
    for (const anchor of [
      'bridge:card:не-uuid',
      'bridge:program:не-uuid',
      'bridge:details:не-uuid',
      'bridge:enroll:не-uuid',
      'bridge:leave:не-uuid',
      'bridge:remove:не-uuid',
      'bridge:card:',
    ]) {
      const handoffs = new Handoffs();
      const { controller } = make({}, handoffs);

      expect(await controller.handleCallback(anchor, actor, {})).toEqual({});

      expect(handoffs.take(PEER)).toEqual(toAddress(CATALOG));
    }
  });

  test('прямой якорь с целью-карточкой — передача на карточку: якорь доверяет только схеме id', async () => {
    const handoffs = new Handoffs();
    const { controller } = make({}, handoffs);

    await controller.handleCallback(`bridge:card:${STREAM}`, actor, {});

    expect(handoffs.take(PEER)).toEqual(toAddress(cardAddress(STREAM)));
  });
});

describe('StreamBridgeController: старый id экрана программы', () => {
  // Решение № 2 брифа: старые адреса программы не поддерживаются.
  test('адрес с прежним id `openSchoolUi/streams/streamProgram` — неизвестный экран, без броска', () => {
    const decoded = codec.decode({
      screen: 'openSchoolUi/streams/streamProgram',
      params: { streamId: STREAM },
    });

    expect(decoded.ok).toBe(false);
    if (!decoded.ok) expect(decoded.error.reason).toBe('unknownScreen');
  });
});
