import * as v from 'valibot';

/** Идентификатор элемента каталога в адресе и в поле входа действия. */
export const BrowseItemId = (description: string) =>
  v.pipe(v.string(), v.uuid(), v.description(description));

/** Номер этапа в программе курса — с нуля, как в адресе этапа. */
export const StageNumber = v.pipe(
  v.number('Введите номер этапа'),
  v.integer('Номер этапа — целое число'),
  v.minValue(0, 'Этапы считаются с нуля'),
  v.description('Номер этапа в программе курса, с нуля'),
);

/** Предок текущего уровня в крошках: уровень и название, без номера. */
export const Crumb = v.object({
  level: v.pipe(
    v.picklist(['course', 'stage', 'module', 'project'], 'Уровень предка'),
    v.description('Уровень предка: курс, этап, модуль или проект'),
  ),
  title: v.pipe(v.string(), v.description('Название предка')),
});

/**
 * Крошки: предки текущего уровня от курса к ближайшему. Текущий уровень
 * крошкой не идёт — у него своё название и позиция.
 */
export const Crumbs = v.pipe(
  v.array(Crumb),
  v.description('Предки текущего уровня, от курса к ближайшему'),
);

/** Позиция уровня в списке родителя: номер с нуля и сколько всего. */
export const ItemPosition = v.object({
  index: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(0),
    v.description('Номер в списке родителя, с нуля'),
  ),
  total: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(1),
    v.description('Сколько элементов в списке родителя'),
  ),
});

/**
 * Соседи по списку родителя — адрес листания на тот же экран. У края
 * списка соседа нет: действие «Пред.» или «След.» скрыто. У этапа соседей
 * нет — этап адресуется номером, его соседи берутся из позиции.
 */
export const NeighborIds = {
  prevId: v.optional(
    v.pipe(
      v.string(),
      v.uuid(),
      v.description('Предыдущий элемент списка родителя; нет — уровень первый'),
    ),
  ),
  nextId: v.optional(
    v.pipe(
      v.string(),
      v.uuid(),
      v.description(
        'Следующий элемент списка родителя; нет — уровень последний',
      ),
    ),
  ),
};

/** Поля строки ребёнка, общие у всех уровней. */
const childRow = {
  title: v.pipe(v.string(), v.description('Название элемента')),
  childCount: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(0),
    v.description('Сколько детей у элемента: модулей, проектов, уроков'),
  ),
};

/** Строка этапа: номер этапа — адрес перехода на его карточку. */
export const StageRow = v.object({ ...childRow, stage: StageNumber });

/** Строка модуля: детей считают по проектам. */
export const ModuleRow = v.object({
  ...childRow,
  moduleId: BrowseItemId('Модуль'),
});

/** Строка проекта: детей считают по урокам. */
export const ProjectRow = v.object({
  ...childRow,
  projectId: BrowseItemId('Проект'),
});

/** Строка урока: детей считают по шагам. */
export const LessonRow = v.object({
  ...childRow,
  lessonId: BrowseItemId('Урок'),
});

/** Строка шага урока: заголовок и статус — для значка 🚧 или 🗄. */
export const StepRow = v.object({
  title: v.pipe(v.string(), v.description('Заголовок шага')),
  status: v.pipe(
    v.picklist(['draft', 'published', 'archived'], 'Статус шага'),
    v.description('Статус шага: черновик 🚧, опубликован, в архиве 🗄'),
  ),
});

/** Дети карточки курса: этапы курса с этапами или модули всей программы. */
export const CourseChildRow = v.union([StageRow, ModuleRow]);

/** Крошки, название текущего уровня и его позиция — общие поля карточек. */
export const CardFields = {
  crumbs: Crumbs,
  title: v.pipe(v.string(), v.description('Название текущего уровня')),
  position: ItemPosition,
};
