import {
  CourseJsonRepo,
  type CourseRepo,
  createCourseModule,
  LessonJsonRepo,
  type LessonRepo,
  ModuleJsonRepo,
  type ModuleRepo,
  StepJsonRepo,
  type StepRepo,
} from '@u7-scl/be-course';
import { createDossierModule } from '@u7-scl/be-dossier';
import {
  createMessagesModule,
  MessageJsonRepo,
  type MessageRepo,
} from '@u7-scl/be-messages';
import {
  createPeerReviewModule,
  ReviewCampaignJsonRepo,
  type ReviewCampaignRepo,
  ReviewJsonRepo,
  type ReviewRepo,
} from '@u7-scl/be-peer-review';
import {
  createQuestionnaireModule,
  QuestionnaireJsonRepo,
  type QuestionnaireRepo,
} from '@u7-scl/be-questionnaire';
import {
  createStreamModule,
  EnrollmentAttemptJsonRepo,
  GroupParticipantJsonRepo,
  GroupReviewJsonRepo,
  GroupSetupJsonRepo,
  GroupSetupSlot,
  type StreamDeps,
  StreamJsonRepo,
  StreamNumeratorJsonRepo,
  StreamTopicsSlot,
  StudentJsonRepo,
} from '@u7-scl/be-stream';
import { createUserModule, UserJsonRepo, type UserRepo } from '@u7-scl/be-user';
import { createWishModule, WishJsonRepo, type WishRepo } from '@u7-scl/be-wish';
import { CourseModuleDef } from '@u7-scl/domain/course/contract';
import { DossierModuleDef } from '@u7-scl/domain/dossier/contract';
import { MessagesModuleDef } from '@u7-scl/domain/messages/contract';
import { PeerReviewModuleDef } from '@u7-scl/domain/peer-review/contract';
import { QuestionnaireModuleDef } from '@u7-scl/domain/questionnaire/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { WishModuleDef } from '@u7-scl/domain/wish/contract';
import { LocalZone } from '@u7-scl/kernel';
import type { Identified, Timestamp } from 'dmg-core';
import {
  ApiApp,
  type AppContext,
  type Clock,
  type EventBus,
  InProcEventBus,
  InProcInbox,
  InProcJobScheduler,
  InProcOutbox,
  InProcReplayStore,
  JsonlOperationLog,
  type ModuleFactory,
} from 'dmg-core/app';
import { appClock } from './app-clock';
import { ConsoleLogger } from './console-logger';
import { DATA_FILES, JOB_RUNS_FILE, OPLOG_DIR } from './data-layout';
import { JobRunJsonRepo } from './infra/job-run-json-repo';
import type { Logger } from './logger';
import { createSchool, type School } from './school';
import { SchoolRoster } from './school/school-roster';
import type { U7AppEnv, U7AppPorts, U7AppResolver } from './u7-app.types';
import { U7CallerResolver } from './u7-caller-resolver';

/**
 * Приложение u7-school — корень сборки (D-50): по окружению строит
 * репозитории `<dbDir>/…`, приложение DMG (все модули по `dependsOn` на своих
 * репозиториях), шину DMG, планировщик заданий модулей и держатель порта тем
 * (`streamTopics`). Наружу отдаёт приложение DMG (`apiApp`), шину DMG
 * (`eventBus`), школу и резолвер `callers`. Контроллеры и транспорт строит
 * раннер.
 */
export class U7App {
  /** Приложение DMG — единственный вход в модули (D-49). */
  readonly apiApp: ApiApp<Identified>;
  /** Шина DMG: подписка по Def, публикация конвертов. */
  readonly eventBus: EventBus;
  readonly school: School;
  readonly appResolver: U7AppResolver;
  readonly callers: U7CallerResolver;
  /**
   * Порт тем группы студентов: раннер привязывает адаптер бота после
   * сборки мессенджера; до привязки вызовы отказывают — поток без темы.
   */
  readonly streamTopics: StreamTopicsSlot;
  /**
   * Порт настроек группы студентов: раннер привязывает адаптер бота; до
   * привязки проверка группы молчит (сборка без бота).
   */
  readonly groupSetup: GroupSetupSlot;

  /** Задания модулей по расписанию (D-71): запускает `start()`, снимает `stop()`. */
  private readonly scheduler: InProcJobScheduler;
  /** История прогонов заданий: точка отсчёта расписания после перевода часов. */
  private readonly jobRuns: JobRunJsonRepo;
  /** Имена заданий модулей — ключи истории прогонов. */
  private readonly jobNames: readonly string[];

  constructor(env: U7AppEnv, ports: U7AppPorts = {}) {
    const { dbDir } = env;

    if (env.mode === 'production' && ports.school) {
      throw new Error(
        'Порт school в production: списки школы задаёт статика сборки',
      );
    }

    const school = createSchool({
      communityGroup: env.communityGroup,
      studentGroup: env.studentGroup,
      ...ports.school,
    });
    const roster = new SchoolRoster(
      school.mentors,
      school.organizers,
      school.studentGroup.inviteUrl,
    );

    const logger = ports.logger ?? new ConsoleLogger();
    const bus = new InProcEventBus(logger);
    const appResolver: U7AppResolver = {
      logger,
      mode: env.mode,
      eventBus: bus,
      school,
    };

    // ══ Peer-review: репозитории кампаний и отзывов (DMG) ══
    const reviewCampaignRepo = new ReviewCampaignJsonRepo(
      `${dbDir}/${DATA_FILES['review-campaign']}`,
    );
    const reviewRepo = new ReviewJsonRepo(`${dbDir}/${DATA_FILES.review}`);

    // Держатель порта тем: адаптер бота привяжется после сборки мессенджера.
    const streamTopics = new StreamTopicsSlot();
    // Держатель порта настроек группы: адаптер бота привяжется там же.
    const groupSetup = new GroupSetupSlot();

    // ══ DMG: модули по `dependsOn` — каждый на своих репозиториях ══
    const context = U7App.dmgContext(env, bus, appClock, logger);
    const dmg = U7App.dmgApp(context, {
      users: new UserJsonRepo(`${dbDir}/${DATA_FILES.user}`),
      courses: new CourseJsonRepo(`${dbDir}/${DATA_FILES.course}`),
      modules: new ModuleJsonRepo(`${dbDir}/${DATA_FILES.module}`),
      lessons: new LessonJsonRepo(`${dbDir}/${DATA_FILES.lesson}`),
      steps: new StepJsonRepo(`${dbDir}/${DATA_FILES.step}`),
      wishes: new WishJsonRepo(`${dbDir}/${DATA_FILES.wish}`),
      questionnaires: new QuestionnaireJsonRepo(
        `${dbDir}/${DATA_FILES.questionnaire}`,
      ),
      campaigns: reviewCampaignRepo,
      reviews: reviewRepo,
      messages: new MessageJsonRepo(`${dbDir}/${DATA_FILES.message}`),
      streams: new StreamJsonRepo(`${dbDir}/${DATA_FILES.stream}`),
      students: new StudentJsonRepo(`${dbDir}/${DATA_FILES.student}`),
      attempts: new EnrollmentAttemptJsonRepo(
        `${dbDir}/${DATA_FILES['enrollment-attempt']}`,
      ),
      participants: new GroupParticipantJsonRepo(
        `${dbDir}/${DATA_FILES['group-participant']}`,
      ),
      groupReviews: new GroupReviewJsonRepo(
        `${dbDir}/${DATA_FILES['group-review']}`,
      ),
      groupSetups: new GroupSetupJsonRepo(
        `${dbDir}/${DATA_FILES['group-setup']}`,
      ),
      streamNumerators: new StreamNumeratorJsonRepo(
        `${dbDir}/${DATA_FILES['stream-numerator']}`,
      ),
      schoolId: school.id,
      school: roster,
      // День старта потока — день школы: зона приходит из сборки.
      schoolZone: LocalZone.of(school.timeZone),
      // Срок жизни темы завершённого потока — свойство школы.
      topicLifetimeDays: school.topicLifetimeDays,
      // Срок пересмотра выпускника — тоже свойство школы.
      alumniReviewMonths: school.alumniReviewMonths,
      // Последний номер потока «до системы»: первый новый поток школы — 10.
      streamNumberBase: school.streamNumberBase,
      topics: streamTopics,
      groupSetup,
    });

    const startDelayMs = ports.jobStartDelayMs;

    this.jobRuns = new JobRunJsonRepo(`${dbDir}/${JOB_RUNS_FILE}`, logger);
    this.jobNames = dmg.modules.flatMap((m) => m.jobs.map((j) => j.name));
    this.scheduler = new InProcJobScheduler({
      api: dmg.api,
      modules: dmg.modules,
      clock: appClock,
      logger,
      store: this.jobRuns,
      ...(startDelayMs === undefined ? {} : { startDelayMs }),
    });

    this.apiApp = dmg.api;
    this.eventBus = bus;
    this.school = school;
    this.appResolver = appResolver;
    this.callers = new U7CallerResolver(dmg.api, roster);
    this.streamTopics = streamTopics;
    this.groupSetup = groupSetup;

    // Реакции модулей — на шину до первого `dispatch` (события UC идут в outbox).
    dmg.api.subscribe();
  }

  /** Запускает периодические задания модулей (D-71). */
  start(): void {
    this.scheduler.start();
  }

  /** Останавливает задания; идущий прогон не прерывает. */
  stop(): void {
    this.scheduler.stop();
  }

  /**
   * Перевзводит задания после перевода часов тестового мира (dev `/clock`):
   * таймер прогона идёт по реальному времени, и скачок часов его не приближает.
   * Задание без истории прогонов получает точку отсчёта `before` — момент до
   * перевода, иначе ему не от чего считать упущенный запуск. Перезапуск
   * планировщика догоняет каждое упущенное задание одним прогоном через
   * стартовую задержку. В проде часы не переводятся — метод не вызывается.
   */
  rescheduleJobs(before: Timestamp): void {
    for (const name of this.jobNames) {
      if (this.jobRuns.getLastRunAt(name) === undefined) {
        this.jobRuns.setLastRunAt(name, before);
      }
    }
    this.scheduler.stop();
    this.scheduler.start();
  }

  /**
   * Контекст приложения для модулей DMG: шина DMG, outbox и inbox в процессе
   * (D-47), часы корня сборки, логгер приложения, JSONL-лог операций
   * `<dbDir>/oplog`, отсев повторов команд (D-56) — переданный или в памяти.
   */
  private static dmgContext(
    env: U7AppEnv,
    bus: EventBus,
    clock: Clock,
    logger: Logger,
  ): AppContext {
    return {
      bus,
      outbox: new InProcOutbox(bus),
      inbox: new InProcInbox(),
      clock,
      logger,
      mode: env.mode,
      oplog: new JsonlOperationLog(`${env.dbDir}/${OPLOG_DIR}`, {
        retainDays: 90,
      }),
      replay: env.replay ?? new InProcReplayStore({ clock }),
    };
  }

  /**
   * Приложение DMG: все модули по `dependsOn` — `user`, `course`, `wish`,
   * `peer-review` (кампании), `questionnaire`, `stream`, `messages`, `dossier` — на своих
   * репозиториях, собранные `ApiApp` пакета (D-50). `modules` — их Def для
   * планировщика заданий (D-71).
   */
  private static dmgApp(
    context: AppContext,
    repos: {
      readonly users: UserRepo;
      readonly courses: CourseRepo;
      readonly modules: ModuleRepo;
      readonly lessons: LessonRepo;
      readonly steps: StepRepo;
      readonly wishes: WishRepo;
      readonly questionnaires: QuestionnaireRepo;
      readonly campaigns: ReviewCampaignRepo;
      readonly reviews: ReviewRepo;
      readonly messages: MessageRepo;
      readonly streams: StreamDeps['streams'];
      readonly students: StreamDeps['students'];
      readonly participants: StreamDeps['participants'];
      readonly groupReviews: StreamDeps['groupReviews'];
      readonly streamNumerators: StreamDeps['streamNumerators'];
      readonly attempts: StreamDeps['attempts'];
      readonly schoolId: string;
      readonly school: StreamDeps['school'];
      readonly schoolZone: StreamDeps['schoolZone'];
      readonly topicLifetimeDays: StreamDeps['topicLifetimeDays'];
      readonly alumniReviewMonths: StreamDeps['alumniReviewMonths'];
      readonly streamNumberBase: StreamDeps['streamNumberBase'];
      readonly topics: StreamDeps['topics'];
      readonly groupSetups: StreamDeps['groupSetups'];
      readonly groupSetup: StreamDeps['groupSetup'];
    },
  ) {
    const factories: ModuleFactory<Identified>[] = [
      {
        def: UserModuleDef,
        create: (deps) => createUserModule({ ...deps, users: repos.users }),
      },
      {
        def: CourseModuleDef,
        create: (deps) =>
          createCourseModule({
            ...deps,
            courses: repos.courses,
            modules: repos.modules,
            lessons: repos.lessons,
            steps: repos.steps,
          }),
      },
      {
        def: QuestionnaireModuleDef,
        create: (deps) =>
          createQuestionnaireModule({
            ...deps,
            questionnaires: repos.questionnaires,
          }),
      },
      {
        def: StreamModuleDef,
        create: (deps) =>
          createStreamModule({
            ...deps,
            streams: repos.streams,
            students: repos.students,
            participants: repos.participants,
            groupReviews: repos.groupReviews,
            streamNumerators: repos.streamNumerators,
            attempts: repos.attempts,
            schoolId: repos.schoolId,
            school: repos.school,
            schoolZone: repos.schoolZone,
            topicLifetimeDays: repos.topicLifetimeDays,
            alumniReviewMonths: repos.alumniReviewMonths,
            streamNumberBase: repos.streamNumberBase,
            topics: repos.topics,
            groupSetups: repos.groupSetups,
            groupSetup: repos.groupSetup,
          }),
      },
      {
        def: WishModuleDef,
        create: (deps) => createWishModule({ ...deps, wishes: repos.wishes }),
      },
      {
        def: PeerReviewModuleDef,
        create: (deps) =>
          createPeerReviewModule({
            ...deps,
            campaigns: repos.campaigns,
            reviews: repos.reviews,
          }),
      },
      {
        def: MessagesModuleDef,
        create: (deps) =>
          createMessagesModule({ ...deps, messages: repos.messages }),
      },
      {
        def: DossierModuleDef,
        create: (deps) => createDossierModule(deps),
      },
    ];
    return {
      api: new ApiApp<Identified>(context, factories),
      modules: factories.map((f) => f.def),
    };
  }
}
