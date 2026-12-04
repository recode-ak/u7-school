import type { ProgramCrumbData, ProgramPlaceData } from './program-data';

/** Поток примеров программы: тот же, что в карточке потока. */
export const PROGRAM_STREAM = 'e1a2b3c4-2222-4a5b-8c6d-7e8f90a1b202';

/** Проект примеров: первый из двух. */
export const PROJECT_INTRO = 'f1a2b3c4-3333-4a5b-8c6d-7e8f90a1b203';

/** Второй проект примеров. */
export const PROJECT_PATTERNS = 'f1a2b3c4-3333-4a5b-8c6d-7e8f90a1b204';

/** Третий проект примеров: длинные названия строк. */
export const PROJECT_DATA = 'f1a2b3c4-3333-4a5b-8c6d-7e8f90a1b20a';

/** Урок примеров: первый из двух в проекте. */
export const LESSON_MODULES = 'a2b3c4d5-4444-4a5b-8c6d-7e8f90a1b205';

/** Второй урок примеров. */
export const LESSON_INTERFACES = 'a2b3c4d5-4444-4a5b-8c6d-7e8f90a1b206';

/** Урок второго проекта примеров: первый в проекте. */
export const LESSON_PATTERNS = 'a2b3c4d5-4444-4a5b-8c6d-7e8f90a1b207';

/** Шаг примеров: первый из двух в уроке. */
export const STEP_LAYERS = 'b3c4d5e6-5555-4a5b-8c6d-7e8f90a1b207';

/** Второй шаг примеров. */
export const STEP_CONTRACT = 'b3c4d5e6-5555-4a5b-8c6d-7e8f90a1b208';

/** Шаг, которого в программе уже нет. */
export const STEP_REMOVED = 'b3c4d5e6-5555-4a5b-8c6d-7e8f90a1b209';

/** Шаг-код примеров: вид шага `code`. */
export const STEP_UNITS = 'b3c4d5e6-5555-4a5b-8c6d-7e8f90a1b210';

/** Шаг-файл примеров: вид шага `file`. */
export const STEP_FILE = 'b3c4d5e6-5555-4a5b-8c6d-7e8f90a1b211';

/** Шаг урока второго проекта примеров. */
export const STEP_PATTERNS = 'b3c4d5e6-5555-4a5b-8c6d-7e8f90a1b214';

/** Шаг второго урока примеров. */
export const STEP_INTERFACES = 'b3c4d5e6-5555-4a5b-8c6d-7e8f90a1b215';

/** Шаг примеров без тела. */
export const STEP_EMPTY = 'b3c4d5e6-5555-4a5b-8c6d-7e8f90a1b212';

/** Заголовок проекта примеров. */
export const PROJECT_TITLE = 'Введение в архитектуру';

/** Заголовок урока примеров. */
export const LESSON_TITLE = 'Модули и компоненты';

/** Заголовок шага примеров. */
export const STEP_TITLE = 'Слои приложения';

/** Запись студента примеров: её `studentId` несёт `completion` карточки шага. */
export const STUDENT_RECORD = 'c4d5e6f7-6666-4a5b-8c6d-7e8f90a1b213';

/** Предок уровня урока: проект с местом в модуле. */
export const PROJECT_CRUMB: ProgramCrumbData = {
  level: 'project',
  title: PROJECT_TITLE,
  position: { index: 0, total: 2 },
};

/** Предок уровня шага: урок с местом в проекте. */
export const LESSON_CRUMB: ProgramCrumbData = {
  level: 'lesson',
  title: LESSON_TITLE,
  position: { index: 0, total: 2 },
};

/** Место проекта в модуле: первый из двух. */
export const PROJECT_PLACE: ProgramPlaceData = {
  position: { index: 0, total: 2 },
  nextId: PROJECT_PATTERNS,
};

/** Место урока в проекте: первый из двух. */
export const LESSON_PLACE: ProgramPlaceData = {
  position: { index: 0, total: 2 },
  nextId: LESSON_INTERFACES,
};

/** Место шага в уроке: первый из двух. */
export const STEP_PLACE: ProgramPlaceData = {
  position: { index: 0, total: 2 },
  nextId: STEP_CONTRACT,
};

/** Место шага в уроке: последний из двух — сосед только предыдущий. */
export const STEP_PLACE_LAST: ProgramPlaceData = {
  position: { index: 1, total: 2 },
  prevId: STEP_LAYERS,
};
