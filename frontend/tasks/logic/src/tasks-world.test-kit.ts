import { GetCourseUcDef } from '@o-scl/domain/course/contract';
import {
  AbandonUcDef,
  GetRespondentViewUcDef,
  QUESTIONNAIRE_TASK_KINDS,
  QuestionnaireErrors,
} from '@o-scl/domain/questionnaire/contract';
import {
  ApproveJoinRequestUcDef,
  DeclineJoinRequestUcDef,
  ExcludeOutsiderUcDef,
  GetGroupJoinRequestUcDef,
  GetGroupOutsiderUcDef,
  type GroupOutsiderStatus,
  GroupParticipantErrors,
  KeepOutsiderUcDef,
  STREAM_TASK_KINDS,
} from '@o-scl/domain/stream/contract';
import { ListMyTasksUcDef } from '@o-scl/domain/task/contract';
import { GetUsersByIdsUcDef, type UserView } from '@o-scl/domain/user/contract';
import { CoreErrors, type DomainError, ErrorDef, err, ok } from 'dmg-core';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { TasksTestSet } from './tasks-test-set.test-kit';

// Мир тестов кода «Моих задач»: что отвечают чтения задач, заявок,
// участников без основания и профилей и четыре команды решения. Задачи мир отдаёт в том порядке, в каком
// их отдаёт домен (давние первыми), страницу сужает так же, как домен
// (`MyTasksDqs`: за краем — последняя, пусто — 0); правила порядка и сужения
// держат тесты домена. Заявки — по минимуму домена: решённую второй раз не
// решить (`REQUEST_NOT_PENDING`), чужого участника нет (`NOT_FOUND`);
// решение закрывает задачу заявки — так делает реакция потоков; реакцию,
// которая ещё не успела, задаёт `settleLate`. Участники без основания — так
// же: решить можно только того, кто в списке (иначе `NOT_OUTSIDER`), решение
// закрывает задачу; `settleOutsider` и `settleOutsiderLate` — решение,
// принятое другим, с закрытой задачей и без. Профили —
// `withPerson`; кого нет — тот без профиля. Анкеты зрителя — `withQuestionnaire`:
// курс, позиция текущего вопроса и статус; прервать можно только анкету в
// работе (завершённую — `NOT_ACTIVE`, прерванную — успех без перемен), задачу
// анкеты прерывание не закрывает: реакция анкет в мире не идёт, `finishLate` —
// анкету завершили или прервали в другом месте. Часы кода экрана — `NOW`.
// Имена вымышленные.

/** Сейчас в тестах: 11.12.2026 07:00 UTC — 12:00 по Уральску. */
export const NOW = Date.UTC(2026, 11, 11, 7, 0);

/** Подача заявок мира: 08.12.2026 09:35 UTC — 14:35 по Уральску, за 3 дня до `NOW`. */
export const REQUESTED_AT = Date.UTC(2026, 11, 8, 9, 35);

/** Открытие задач мира: 09.12.2026 05:00 UTC — за 2 дня до `NOW`. */
export const OPENED_AT = Date.UTC(2026, 11, 9, 5, 0);

/** Вход участников без основания: 02.12.2026 09:35 UTC — 14:35 по Уральску, за 9 дней до `NOW`. */
export const JOINED_AT = Date.UTC(2026, 11, 2, 9, 35);

/** Заявки мира: участник группы, подавший и задача. */
export const ALIYA = {
  participantId: '00000000-0000-4000-8000-0000000f0001',
  userId: '00000000-0000-4000-8000-0000000a0101',
  taskId: '00000000-0000-4000-8000-0000000c0001',
  name: 'Алия Студентова',
  nick: 'aliya_s',
} as const;
export const BAUYRZHAN = {
  participantId: '00000000-0000-4000-8000-0000000f0002',
  userId: '00000000-0000-4000-8000-0000000a0102',
  taskId: '00000000-0000-4000-8000-0000000c0002',
  name: 'Бауыржан Ахметов',
  nick: 'baur_a',
} as const;
export const CHINGIZ = {
  participantId: '00000000-0000-4000-8000-0000000f0003',
  userId: '00000000-0000-4000-8000-0000000a0103',
  taskId: '00000000-0000-4000-8000-0000000c0003',
  name: 'Чингиз Омаров',
  nick: 'chingiz_o',
} as const;

/** Участник без основания мира. */
export const ASKAR = {
  participantId: '00000000-0000-4000-8000-0000000f0004',
  userId: '00000000-0000-4000-8000-0000000a0104',
  taskId: '00000000-0000-4000-8000-0000000c0004',
  name: 'Аскар Жумабаев',
  nick: 'askar_zh',
} as const;

/** Курсы анкет мира: так их отдаёт `getCourse` (в мире — только название). */
export const JS_COURSE = {
  courseId: '00000000-0000-4000-8000-0000000d0001',
  title: 'JavaScript с нуля',
} as const;
export const PY_COURSE = {
  courseId: '00000000-0000-4000-8000-0000000d0002',
  title: 'Python для анализа данных',
} as const;

/** Начатые анкеты зрителя: анкета, задача и курс. */
export const JS_FORM = {
  questionnaireId: '00000000-0000-4000-8000-0000000e0001',
  taskId: '00000000-0000-4000-8000-0000000c0011',
  course: JS_COURSE,
} as const;
export const PY_FORM = {
  questionnaireId: '00000000-0000-4000-8000-0000000e0002',
  taskId: '00000000-0000-4000-8000-0000000c0012',
  course: PY_COURSE,
} as const;

/** Анкета мира. */
export type Form = typeof JS_FORM | typeof PY_FORM;

/** Статус анкеты в ответе `getRespondentView`. */
type FormStatus = 'in_progress' | 'completed' | 'abandoned';

/** Анкета мира: статус и позиция текущего вопроса (у анкеты в работе). */
type FormSeed = { status: FormStatus; index: number; total: number };

/** Человек дела мира: подавший заявку или участник без основания. */
export type Applicant =
  | typeof ALIYA
  | typeof BAUYRZHAN
  | typeof CHINGIZ
  | typeof ASKAR;

/** Статус заявки в ответе `getGroupJoinRequest`. */
export type RequestStatus = 'pending' | 'approved' | 'declined';

/** Задача мира — так её отдаёт `listMyTasks`. */
export type TaskSeed = {
  readonly taskId: string;
  readonly kind: string;
  readonly key: string;
  readonly refs: Record<string, string>;
  readonly openedAt: number;
};

/** Участник без основания мира: человек, решение и момент входа (вышел — нет). */
type OutsiderSeed = {
  userId: string;
  status: GroupOutsiderStatus;
  since?: number;
};

/** Заявка мира: человек, статус и момент подачи. */
type RequestSeed = {
  userId: string;
  status: RequestStatus;
  requestedAt: number;
};

const T0 = Date.UTC(2026, 7, 26, 10);

/** Запись профиля человека мира: так её отдаёт `getUsersByIds`. */
export const profileOf = (
  who: Applicant,
  directChannel?: 'open' | 'blocked',
): UserView => ({
  uuid: who.userId,
  name: who.name,
  nick: who.nick,
  ...(directChannel === undefined ? {} : { directChannel }),
  telegramId: 4_000_000_100,
  roles: ['GUEST'],
  createdAt: T0,
  updatedAt: T0,
  version: 1,
});

/** Задача заявки в группу на подавшего `who`. */
export const joinTask = (who: Applicant): TaskSeed => ({
  taskId: who.taskId,
  kind: STREAM_TASK_KINDS.groupJoinRequest,
  key: who.participantId,
  refs: { participantId: who.participantId, userId: who.userId },
  openedAt: OPENED_AT,
});

/** Задача участника без основания `who`. */
export const outsiderTask = (who: Applicant): TaskSeed => ({
  taskId: who.taskId,
  kind: STREAM_TASK_KINDS.groupOutsider,
  key: who.participantId,
  refs: { participantId: who.participantId, userId: who.userId },
  openedAt: OPENED_AT,
});

/** Задача анкеты `form`; `withCourse: false` — в `refs` курса нет. */
export const questionnaireTask = (form: Form, withCourse = true): TaskSeed => ({
  taskId: form.taskId,
  kind: QUESTIONNAIRE_TASK_KINDS.complete,
  key: form.questionnaireId,
  refs: withCourse
    ? { questionnaireId: form.questionnaireId, courseId: form.course.courseId }
    : { questionnaireId: form.questionnaireId },
  openedAt: OPENED_AT,
});

/** Отказ UC на проводе. */
export const refuse = (error: DomainError) => err(ErrorDef.serialize(error));

type Call = { readonly input: unknown };

export class TasksWorld {
  /** Открытые задачи зрителя в порядке домена. */
  private tasks: TaskSeed[] = [];
  /** Заявки по участнику группы. */
  private readonly requests = new Map<string, RequestSeed>();
  /** Участники без основания по участнику группы. */
  private readonly outsiders = new Map<string, OutsiderSeed>();
  /** Анкеты зрителя по анкете. */
  private readonly forms = new Map<string, FormSeed>();
  /** Люди с профилем и их личный чат с ботом (нет — открыт); прочие — без профиля. */
  private readonly people = new Map<
    Applicant,
    'open' | 'blocked' | undefined
  >();

  /** Ждущая заявка `who` с задачей у зрителя: задачи — в порядке вызовов. */
  withRequest(who: Applicant, requestedAt = REQUESTED_AT): this {
    this.tasks.push(joinTask(who));
    this.requests.set(who.participantId, {
      userId: who.userId,
      status: 'pending',
      requestedAt,
    });
    return this;
  }

  /** Участник без основания `who` в списке с задачей у зрителя: задачи — в порядке вызовов. */
  withOutsider(who: Applicant, since = JOINED_AT): this {
    this.tasks.push(outsiderTask(who));
    this.outsiders.set(who.participantId, {
      userId: who.userId,
      status: 'listed',
      since,
    });
    return this;
  }

  /**
   * Начатая анкета `form` с задачей у зрителя: текущий вопрос `index` из
   * `total`; `withCourse: false` — задача без курса. Задачи — в порядке вызовов.
   */
  withQuestionnaire(
    form: Form,
    { index = 8, total = 10, withCourse = true } = {},
  ): this {
    this.tasks.push(questionnaireTask(form, withCourse));
    this.forms.set(form.questionnaireId, {
      status: 'in_progress',
      index,
      total,
    });
    return this;
  }

  /**
   * Анкету завершили или прервали в другом месте, а реакция анкет задачу ещё
   * не закрыла: статус сменился, задача по-прежнему в выдаче `listMyTasks`.
   */
  finishLate(form: Form, status: 'completed' | 'abandoned'): this {
    const found = this.forms.get(form.questionnaireId);
    if (found !== undefined) found.status = status;
    return this;
  }

  /** Задача как есть — вид или `refs`, каких UI может не знать. */
  withTask(task: TaskSeed): this {
    this.tasks.push(task);
    return this;
  }

  /** Профиль подавшего; без него `getUsersByIds` его не находит. `blocked` — личный чат закрыт. */
  withPerson(who: Applicant, directChannel?: 'open' | 'blocked'): this {
    this.people.set(who, directChannel);
    return this;
  }

  /** Заявку решили: статус сменился, задача закрыта реакцией потоков. */
  settle(who: Applicant, status: 'approved' | 'declined'): this {
    this.settleLate(who, status);
    this.tasks = this.tasks.filter((task) => task.key !== who.participantId);
    return this;
  }

  /**
   * Заявку решили, а реакция потоков задачу ещё не закрыла: статус сменился,
   * задача заявки по-прежнему в выдаче `listMyTasks`.
   */
  settleLate(who: Applicant, status: 'approved' | 'declined'): this {
    const request = this.requests.get(who.participantId);
    if (request !== undefined) request.status = status;
    return this;
  }

  /** Участника решили (или он вышел): статус сменился, задача закрыта. */
  settleOutsider(who: Applicant, status: 'excluded' | 'kept' | 'gone'): this {
    this.settleOutsiderLate(who, status);
    this.closeOutsiderTask(who.participantId);
    return this;
  }

  /**
   * Участника решили (или он вышел), а задача ещё открыта: реакция потоков не
   * успела или сверки ещё не было. Вышедший — без момента входа.
   */
  settleOutsiderLate(
    who: Applicant,
    status: 'excluded' | 'kept' | 'gone',
  ): this {
    const outsider = this.outsiders.get(who.participantId);
    if (outsider === undefined) return this;
    outsider.status = status;
    if (status === 'gone') delete outsider.since;
    return this;
  }

  /** Набор «Моих задач» с кодом на часах `NOW` и мир, отвечающий на UC. */
  kit(now: () => number = () => NOW): RuntimeKit {
    const kit = new RuntimeKit(TasksTestSet.codes(now));
    kit.ucs.answer(ListMyTasksUcDef, (call) => this.page(call));
    kit.ucs.answer(GetUsersByIdsUcDef, (call) => {
      const ids = (call.input as { userIds: readonly string[] }).userIds;
      return ok(
        [...this.people]
          .filter(([who]) => ids.includes(who.userId))
          .map(([who, directChannel]) => profileOf(who, directChannel)),
      );
    });
    kit.ucs.answer(GetGroupJoinRequestUcDef, (call) => {
      const found = this.request(call);
      if (!found.ok) return found;
      const { userId, status, requestedAt } = found.value;
      return ok({ userId, status, requestedAt });
    });
    const decide = (status: 'approved' | 'declined') => (call: Call) => {
      const found = this.request(call);
      if (!found.ok) return found;
      if (found.value.status !== 'pending') {
        return refuse(GroupParticipantErrors.REQUEST_NOT_PENDING.make());
      }
      found.value.status = status;
      const id = (call.input as { participantId: string }).participantId;
      this.tasks = this.tasks.filter((task) => task.key !== id);
      return ok({});
    };
    kit.ucs.answer(ApproveJoinRequestUcDef, decide('approved'));
    kit.ucs.answer(DeclineJoinRequestUcDef, decide('declined'));
    this.answerOutsiders(kit);
    this.answerForms(kit);
    return kit;
  }

  /**
   * Анкеты и курсы: `getRespondentView` — статус и текущий вопрос (у анкеты в
   * работе), чужой анкеты нет — `NOT_FOUND`; `getCourse` — название курса;
   * `abandon` — как домен: в работе — прервана, прерванная — успех, завершённая
   * — `NOT_ACTIVE`. Задачу анкеты прерывание не закрывает (реакции в мире нет).
   */
  private answerForms(kit: RuntimeKit): void {
    kit.ucs.answer(GetRespondentViewUcDef, (call) => {
      const id = (call.input as { questionnaireId: string }).questionnaireId;
      const form = this.forms.get(id);
      if (form === undefined) {
        return refuse(
          QuestionnaireErrors.NOT_FOUND.make({ questionnaireId: id }),
        );
      }
      return ok({
        questionnaireId: id,
        kind: 'standard',
        status: form.status,
        ...(form.status === 'in_progress'
          ? {
              question: {
                code: 'q',
                kind: 'single',
                text: 'Какой у тебя опыт?',
                options: [],
                index: form.index,
                total: form.total,
              },
            }
          : {}),
      });
    });
    kit.ucs.answer(GetCourseUcDef, (call) => {
      const id = (call.input as { courseId: string }).courseId;
      const course = [JS_COURSE, PY_COURSE].find((c) => c.courseId === id);
      return course === undefined
        ? refuse(CoreErrors.SERVER_INTERNAL.make())
        : ok({ uuid: course.courseId, title: course.title } as never);
    });
    kit.ucs.answer(AbandonUcDef, (call) => {
      const id = (call.input as { questionnaireId: string }).questionnaireId;
      const form = this.forms.get(id);
      if (form === undefined) {
        return refuse(
          QuestionnaireErrors.NOT_FOUND.make({ questionnaireId: id }),
        );
      }
      if (form.status === 'completed') {
        return refuse(QuestionnaireErrors.NOT_ACTIVE.make());
      }
      form.status = 'abandoned';
      return ok({});
    });
  }

  /** Чтение участника без основания и два решения: решить можно только того, кто в списке. */
  private answerOutsiders(kit: RuntimeKit): void {
    kit.ucs.answer(GetGroupOutsiderUcDef, (call) => {
      const found = this.outsider(call);
      if (!found.ok) return found;
      const { userId, status, since } = found.value;
      return ok(
        since === undefined ? { userId, status } : { userId, status, since },
      );
    });
    const decide = (status: 'excluded' | 'kept') => (call: Call) => {
      const found = this.outsider(call);
      if (!found.ok) return found;
      if (found.value.status !== 'listed') {
        return refuse(GroupParticipantErrors.NOT_OUTSIDER.make());
      }
      found.value.status = status;
      this.closeOutsiderTask(
        (call.input as { participantId: string }).participantId,
      );
      return ok({});
    };
    kit.ucs.answer(ExcludeOutsiderUcDef, decide('excluded'));
    kit.ucs.answer(KeepOutsiderUcDef, decide('kept'));
  }

  /** Задачу участника закрыла реакция потоков; задача заявки того же участника цела. */
  private closeOutsiderTask(participantId: string): void {
    this.tasks = this.tasks.filter(
      (task) =>
        task.kind !== STREAM_TASK_KINDS.groupOutsider ||
        task.key !== participantId,
    );
  }

  /** Участник без основания по участнику из входа; нет — отказ `NOT_FOUND`. */
  private outsider(call: Call) {
    const id = (call.input as { participantId: string }).participantId;
    const outsider = this.outsiders.get(id);
    return outsider === undefined
      ? refuse(GroupParticipantErrors.NOT_FOUND.make({ participantId: id }))
      : ok(outsider);
  }

  /** Страница как у домена: за краем — последняя, пусто — 0 без задачи. */
  private page(call: Call) {
    const asked = (call.input as { page?: number }).page ?? 0;
    const total = this.tasks.length;
    if (total === 0) return ok({ total, page: 0 });
    const page = Math.min(asked, total - 1);
    return ok({ total, page, task: this.tasks[page] });
  }

  /** Заявка по участнику из входа; нет — отказ `NOT_FOUND`. */
  private request(call: Call) {
    const id = (call.input as { participantId: string }).participantId;
    const request = this.requests.get(id);
    return request === undefined
      ? refuse(GroupParticipantErrors.NOT_FOUND.make({ participantId: id }))
      : ok(request);
  }
}
