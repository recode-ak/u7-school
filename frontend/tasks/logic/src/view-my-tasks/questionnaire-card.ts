import { GetCourseUcDef } from '@o-scl/domain/course/contract';
import {
  GetRespondentViewUcDef,
  QUESTIONNAIRE_TASK_KINDS,
  QuestionnaireTaskRefs,
} from '@o-scl/domain/questionnaire/contract';
import { QuestionnaireProgress } from '@o-scl/fe-app';
import * as v from 'valibot';
import {
  type CardRead,
  type MyTask,
  type MyTaskKind,
  type MyTasksRead,
  NOT_WAITING,
} from './my-tasks.types';

/**
 * Начатая анкета на «Моих задачах»: карточку дочитывают `getRespondentView`
 * (сколько вопросов осталось — `QuestionnaireProgress`) и `getCourse` по
 * курсу из `refs` (курса нет или отказ — без курса). Анкета не в работе или
 * чтение анкеты отказало — дело уже не ждёт: экран его не показывает. Человека
 * и дней ожидания у карточки нет, строки итога — тоже.
 */
export class QuestionnaireCard implements MyTaskKind {
  readonly taskKind = QUESTIONNAIRE_TASK_KINDS.complete;

  async card(task: MyTask, read: MyTasksRead): Promise<CardRead> {
    const refs = v.safeParse(QuestionnaireTaskRefs.complete, task.refs);
    if (!refs.success) return undefined;
    const { questionnaireId, courseId } = refs.output;
    const view = await read(GetRespondentViewUcDef, { questionnaireId });
    if (!view.ok) return NOT_WAITING;
    const { status, question } = view.value;
    if (status !== 'in_progress' || question === undefined) return NOT_WAITING;
    const course = await QuestionnaireCard.courseTitle(courseId, read);
    return {
      complete: () => ({
        kind: 'questionnaireComplete',
        questionnaireId,
        ...(course === undefined ? {} : { course }),
        remaining: QuestionnaireProgress.remaining(question),
        total: question.total,
      }),
    };
  }

  /** Название курса анкеты; курса нет или чтение отказало — `undefined`. */
  private static async courseTitle(
    courseId: string | undefined,
    read: MyTasksRead,
  ): Promise<string | undefined> {
    if (courseId === undefined) return undefined;
    const course = await read(GetCourseUcDef, { courseId });
    return course.ok ? course.value.title : undefined;
  }
}
