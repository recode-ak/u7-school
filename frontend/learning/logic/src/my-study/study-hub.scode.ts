import {
  GetStudentProgressUcDef,
  ListOwnStudentsUcDef,
  type NavigationTree,
  type StudentStatus,
  type StudentView,
} from '@u7-scl/domain/stream/contract';
import { CardGuard, Visible } from '@u7-scl/fe-app';
import {
  type ProgramSessionData,
  type ProgramStepProgressData,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamProgramScreenDef,
  StudyHubScreenDef,
  StudyProgressScreenDef,
  type StudyRecordStateName,
  StudyStepScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { LearningSubject } from '../shared/learning-subject';
import { ProgramTree } from '../shared/program-tree';
import { StudyRecordMarks } from './study-record-marks';

type Hub = typeof StudyHubScreenDef;
type HubData = DataOf<Hub>;
type HubRecord = NonNullable<HubData['record']>;
type HubRow = NonNullable<HubData['records']>[number];
type HubModule = ProgramStepProgressData;

/** Своя запись в ответе `listOwnStudents`: запись и её поток, если он нашёлся. */
type OwnLine = {
  readonly student: StudentView;
  readonly stream?: { readonly title: string; readonly status: string };
};

/**
 * Состояние закрытой записи по статусу домена: живые записи (`enrolled`,
 * `active`) сюда не доходят — у них состояние считается по прогрессу модуля.
 */
const CLOSED_STATES: Readonly<Record<StudentStatus, StudyRecordStateName>> = {
  enrolled: 'waiting',
  active: 'studying',
  advanced: 'advanced',
  not_advanced: 'notAdvanced',
  unfinished: 'unfinished',
  abandoned: 'left',
};

/**
 * Код хаба учёбы: одну запись или список выбирает правило по порядку — адрес
 * списка, поток из адреса, живая запись, единственная запись, список без живой,
 * «не записан». Записи приходят ответом `listOwnStudents` как есть: экран берёт
 * одну строку на поток (первую — самую новую) и не сортирует. Прогресс читается
 * один раз — у выбранной записи; состояние считает домен, экран только сводит
 * его к шести состояниям хаба.
 *
 * @see ./study-hub.scode.test.ts
 */
export class StudyHubScreenCode extends ScreenCode<Hub, LearningSubject> {
  override readonly actions: Partial<ActionSteps<Hub, LearningSubject>> = {
    startSession: {
      command: ({ data }) => StudyHubScreenCode.input(data),
      done: ({ data }) => StudyHubScreenCode.stepAt(data),
    },
    resumeSession: {
      command: ({ data }) => StudyHubScreenCode.input(data),
      done: ({ data }) => StudyHubScreenCode.stepAt(data),
    },
    endSession: {
      command: ({ data }) => StudyHubScreenCode.input(data),
      done: ({ data }) =>
        StudyHubScreenDef.at({
          streamId: StudyHubScreenCode.recordAt(data).streamId,
        }),
    },
    returnSession: {
      command: ({ data }) => StudyHubScreenCode.input(data),
      done: ({ data }) => StudyHubScreenCode.stepAt(data),
    },
    toProgram: {
      done: ({ data }) =>
        StreamProgramScreenDef.at({
          streamId: StudyHubScreenCode.recordAt(data).streamId,
        }),
    },
    toProgress: {
      done: ({ data }) =>
        StudyProgressScreenDef.at({
          streamId: StudyHubScreenCode.recordAt(data).streamId,
        }),
    },
    toStream: {
      done: ({ data }) =>
        StreamCardScreenDef.at({
          streamId: StudyHubScreenCode.recordAt(data).streamId,
        }),
    },
    toAll: { done: () => StudyHubScreenDef.at({ all: true }) },
    toStreams: { done: () => StreamCatalogScreenDef.at({}) },
    open: {
      done: ({ input }) => StudyHubScreenDef.at({ streamId: input.streamId }),
    },
    mainMenu: { done: () => StudyHubScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Hub, LearningSubject>
  > = {
    startSession: ({ data }) => Visible.when(StudyHubScreenCode.idle(data)),
    resumeSession: ({ data }) => Visible.when(StudyHubScreenCode.running(data)),
    endSession: ({ data }) => Visible.when(StudyHubScreenCode.running(data)),
    returnSession: ({ data }) =>
      Visible.when(StudyHubScreenCode.returnable(data)),
    toProgram: ({ data }) => Visible.when(data.record !== undefined),
    toProgress: ({ data }) => Visible.when(data.record !== undefined),
    // Учащемуся карточка потока — через «Мой прогресс»; когда учёба кончилась
    // (пройдено, итог, ушёл) — здесь: отзывы, участники, у итога «Что дальше?».
    toStream: ({ data }) =>
      Visible.when(
        data.record !== undefined && data.record.state !== 'studying',
      ),
    toAll: ({ data }) =>
      Visible.when(data.record !== undefined && data.hasMany),
    toStreams: ({ data }) =>
      Visible.when(data.record === undefined && data.records === undefined),
    open: ({ data }) => Visible.when(data.records !== undefined),
  };

  override async load({
    params,
    read,
  }: LoadContext<Hub, LearningSubject>): Promise<Result<HubData, DomainError>> {
    const own = await read(ListOwnStudentsUcDef, {});
    if (!own.ok) return own;

    const lines = StudyHubScreenCode.lines(own.value);
    const hasMany = lines.length > 1;
    const chosen = StudyHubScreenCode.choose(lines, params);
    if (chosen === undefined) {
      return ok(
        lines.length === 0
          ? { hasMany: false }
          : { records: StudyHubScreenCode.rows(lines), hasMany },
      );
    }

    const progress = await read(GetStudentProgressUcDef, {
      studentId: chosen.student.uuid,
    });
    if (!progress.ok) return progress;
    return ok({
      record: StudyHubScreenCode.record(chosen, progress.value.progress),
      hasMany,
    });
  }

  /** Запись режима записи: состояние, итог потока, прогресс модуля и текущий шаг. */
  private static record(
    line: OwnLine,
    progress: { module: HubModule; tree: NavigationTree } | undefined,
  ): HubRecord {
    const module: HubModule | undefined =
      progress === undefined
        ? undefined
        : {
            completed: progress.module.completed,
            total: progress.module.total,
          };
    const state = StudyHubScreenCode.state(line.student, module);
    const current =
      state === 'studying' && progress !== undefined
        ? ProgramTree.of(progress.tree).current()
        : undefined;
    return {
      studentId: line.student.uuid,
      streamId: line.student.streamId,
      ...(line.stream === undefined ? {} : { title: line.stream.title }),
      state,
      streamEnded: StudyHubScreenCode.ended(state, line.stream?.status),
      ...(module === undefined ? {} : { module }),
      ...(current === undefined ? {} : { currentStep: current }),
      ...(current === undefined ? {} : { session: line.student.session }),
    };
  }

  /** Строки списка: подпись со значком и состоянием, прогресс здесь не читается. */
  private static rows(lines: readonly OwnLine[]): HubRow[] {
    return lines.map((line) => ({
      streamId: line.student.streamId,
      label: StudyRecordMarks.label(line.student.status, line.stream?.title),
      state: StudyHubScreenCode.state(line.student),
    }));
  }

  /**
   * Одна строка на поток: первая встреченная. Домен отдаёт записи в своём
   * порядке — живая первой, свежие выше, — поэтому первая и есть самая новая.
   */
  private static lines(lines: readonly OwnLine[]): OwnLine[] {
    const seen = new Map<string, OwnLine>();
    for (const line of lines) {
      if (!seen.has(line.student.streamId)) {
        seen.set(line.student.streamId, line);
      }
    }
    return [...seen.values()];
  }

  /**
   * Правило выбора записи: адрес списка — список, поток из адреса — его запись,
   * дальше живая запись, единственная запись, иначе список. `undefined` — режим
   * списка.
   */
  private static choose(
    lines: readonly OwnLine[],
    params: { readonly streamId?: string; readonly all?: boolean },
  ): OwnLine | undefined {
    if (params.all === true) return undefined;
    if (params.streamId !== undefined) {
      const addressed = lines.find(
        (line) => line.student.streamId === params.streamId,
      );
      if (addressed !== undefined) return addressed;
    }
    const live = lines.find((line) => line.student.inProgress);
    if (live !== undefined) return live;
    return lines.length === 1 ? lines[0] : undefined;
  }

  /** Состояние записи хаба: у живых его даёт прогресс модуля, у прочих — статус домена. */
  private static state(
    student: StudentView,
    module?: HubModule,
  ): StudyRecordStateName {
    if (!student.inProgress) return CLOSED_STATES[student.status];
    // Зачислен, поток не запущен: ни шага, ни занятия — ждёт старта.
    if (student.enrolled) return 'waiting';
    const full =
      module !== undefined &&
      module.total > 0 &&
      module.completed >= module.total;
    return full ? 'programDone' : 'studying';
  }

  /** Поток закрыт и у записи уже есть итог — «поток завершён». */
  private static ended(
    state: StudyRecordStateName,
    streamStatus: string | undefined,
  ): boolean {
    if (
      state !== 'advanced' &&
      state !== 'notAdvanced' &&
      state !== 'unfinished'
    ) {
      return false;
    }
    return streamStatus === 'completed' || streamStatus === 'archived';
  }

  /** Блок занятия записи: есть только у живой записи со шагом. */
  private static sessionOf(data: HubData): ProgramSessionData | undefined {
    return data.record?.session;
  }

  /** Занятия нет, а начать можно: блок занятия есть, открытого занятия нет. */
  private static idle(data: HubData): boolean {
    const session = StudyHubScreenCode.sessionOf(data);
    return session !== undefined && session.open === undefined;
  }

  /** Занятие идёт: блок занятия есть и оно открыто. */
  private static running(data: HubData): boolean {
    return StudyHubScreenCode.sessionOf(data)?.open !== undefined;
  }

  /** Окно возврата открыто: в блоке занятия есть срок возврата (DOM-18). */
  private static returnable(data: HubData): boolean {
    return StudyHubScreenCode.sessionOf(data)?.returnableUntil !== undefined;
  }

  /** Вход действий занятия: запись и поток выбранной записи. */
  private static input(data: HubData): {
    readonly studentId: string;
    readonly streamId: string;
  } {
    const record = StudyHubScreenCode.recordAt(data);
    return { studentId: record.studentId, streamId: record.streamId };
  }

  /** Переход на текущий шаг: поток из записи, адрес шага — из дерева прогресса. */
  private static stepAt(data: HubData) {
    const record = StudyHubScreenCode.recordAt(data);
    const current = CardGuard.required(
      record.currentStep,
      'studyHub',
      'текущего шага',
    );
    return StudyStepScreenDef.at({
      streamId: record.streamId,
      projectId: current.projectId,
      lessonId: current.lessonId,
      stepId: current.stepId,
    });
  }

  /** Запись режима записи: действия программы и карточки потока без неё не работают. */
  private static recordAt(data: HubData): HubRecord {
    return CardGuard.required(data.record, 'studyHub', 'записи');
  }
}
