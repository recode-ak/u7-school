import { ListOwnStudentsUcDef } from '@u7-scl/domain/stream/contract';
import { ListMyTasksUcDef } from '@u7-scl/domain/task/contract';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { CourseCardScreenDef } from '../../courses/browse-courses/course-card.screen';
import { StudyHubScreenDef } from '../../learning/my-study/study-hub.screen';
import { MentorStreamsScreenDef } from '../../mentoring/my-streams/mentor-streams.screen';
import { ProfileScreenDef } from '../../profile/view-profile/profile.screen';
import { SchoolHubScreenDef } from '../../school/explore-school/school-hub.screen';
import { MyTasksScreenDef } from '../../tasks/view-my-tasks/my-tasks.screen';

/**
 * Главное меню: приветствие по имени и двери в разделы. «Школа», «Курсы» и
 * «Профиль» — всем; «Моя учёба» — тем, у кого есть записи студента (данные
 * экрана); «Мои задачи» — тому, чьего решения ждут дела (число дел — данные
 * экрана, `listMyTasks`); «Менторинг» — ментору школы и админу (по субъекту). Показ — не
 * защита: права проверяет UC раздела. Имя временное — приветствие без имени
 * и просьба вписать его в профиле.
 */
export const HomeMenuScreenDef = ScreenDef.define({
  name: 'homeMenu',
  label: 'Главное меню',
  description:
    'Приветствие и разделы школы: «Школа», «Курсы» и «Профиль» видны всем, «Моя учёба» — студенту, «Мои задачи» с числом дел — тому, чьего решения ждут дела, «Менторинг» — ментору школы и админу; имя временное — просьба вписать его в профиле; «Помощь» показывает или скрывает, как со мной работать: кнопки, ввод, команды, уведомления.',
  hint: 'Выбери раздел',
  params: v.strictObject({}),
  reads: [ListOwnStudentsUcDef, ListMyTasksUcDef],
  data: v.object({
    name: v.pipe(
      v.string(),
      v.description('Имя человека для приветствия; пусто — без имени'),
    ),
    hasStudy: v.pipe(
      v.boolean(),
      v.description('Есть ли у человека записи студента'),
    ),
    nameMissing: v.pipe(
      v.boolean(),
      v.description('Имя временное: человек его ещё не указал'),
    ),
    tasksCount: v.pipe(
      v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))),
      v.description(
        'Открытых дел, которые ждут решения человека; нет или чтение отказало — поля нет',
      ),
    ),
  }),
  state: v.strictObject({
    help: v.pipe(
      v.boolean(),
      v.description('Показан ли под приветствием блок «как со мной работать»'),
    ),
  }),
  actions: {
    school: {
      label: '🏫 Школа',
      description: 'Визитная карточка школы: кто мы, где учим, отзывы.',
      to: (): readonly AnyScreenDef[] => [SchoolHubScreenDef],
    },
    courses: {
      label: '📖 Курсы',
      description: 'Каталог курсов школы.',
      to: (): readonly AnyScreenDef[] => [CourseCardScreenDef],
    },
    study: {
      label: '🎓 Моя учёба',
      description: 'Учёба студента; кнопка видна, когда есть записи студента.',
      to: (): readonly AnyScreenDef[] => [StudyHubScreenDef],
    },
    tasks: {
      label: '📋 Мои задачи',
      description:
        'Дела, которые ждут моего решения; кнопка с числом дел видна, когда они есть.',
      hint: 'Дела, которые ждут твоего решения',
      to: (): readonly AnyScreenDef[] => [MyTasksScreenDef],
    },
    mentoring: {
      label: '🛠️ Менторинг',
      description: 'Потоки ментора; кнопка видна ментору школы и админу.',
      to: (): readonly AnyScreenDef[] => [MentorStreamsScreenDef],
    },
    profile: {
      label: '👤 Профиль',
      description: 'Свой профиль: имя, достижения, потоки, настройки.',
      hint: 'Твоё имя, достижения и настройки — так тебя видят другие',
      to: (): readonly AnyScreenDef[] => [ProfileScreenDef],
    },
  },
  locals: {
    help: {
      label: '❓ Помощь',
      description:
        'Показывает или скрывает под приветствием, как со мной работать: кнопки, ввод, команды, уведомления.',
      hint: 'Подсказки: кнопки, ввод, команды, уведомления — показать и скрыть',
    },
  },
  examples: {
    guest: {
      label: 'Гость',
      description: 'Записей студента нет: «Школа» и «Курсы».',
      params: {},
      data: { name: 'Алия', hasStudy: false, nameMissing: false },
      state: { help: false },
    },
    student: {
      label: 'Студент',
      description: 'Есть записи студента: добавляется «Моя учёба».',
      params: {},
      data: { name: 'Алия', hasStudy: true, nameMissing: false },
      state: { help: false },
    },
    helpOpen: {
      label: 'Справка открыта',
      description:
        'Под приветствием блок «Как со мной работать:» — кнопки, ввод, команды, уведомления.',
      params: {},
      data: { name: 'Алия', hasStudy: true, nameMissing: false },
      state: { help: true },
    },
    organizer: {
      label: 'Организатор с делами',
      description:
        'Решения ждут три дела: «📋 Мои задачи (3)» после разделов учёбы.',
      params: {},
      data: {
        name: 'Бахыт',
        hasStudy: false,
        nameMissing: false,
        tasksCount: 3,
      },
      state: { help: false },
    },
    anonymous: {
      label: 'Субъекта нет',
      description: 'Человека нет — приветствие без имени, состав гостя.',
      params: {},
      data: { name: '', hasStudy: false, nameMissing: false },
      state: { help: false },
    },
    nameMissing: {
      label: 'Имя не указано',
      description:
        'Имя временное — приветствие без имени и просьба вписать его в «Профиле».',
      params: {},
      data: { name: '', hasStudy: false, nameMissing: true },
      state: { help: false },
    },
  },
});
