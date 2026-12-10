import { describe, expect, it } from 'bun:test';
import { GetCourseUcDef } from '@u7-scl/domain/course/contract';
import { ModuleFacades } from 'dmg-core/app';
import {
  expectOk,
  testAppContext,
  testTrace,
  useTempDir,
} from 'dmg-core/testing';
import {
  anonymous,
  COURSE,
  courseState,
  T0,
} from './course/uc/course-uc.fixture';
import { createCourseModule } from './course.module';
import {
  CourseJsonRepo,
  LessonJsonRepo,
  ModuleJsonRepo,
  StepJsonRepo,
} from './infra';

// Smoke модуля (D-127): модуль собран на настоящих json-репозиториях во
// временном каталоге — одна команда через `dispatch` читает курс с диска.
// У модуля нет ER и Job (`reactions`, `jobs` пусты), поэтому `subscribe` и
// `runJob` не проверяются. Сценарии UC — в их тестах.

const dir = useTempDir('course-module-');

/** Файлы репозиториев — как в живом корне данных: по файлу на агрегат. */
const file = (name: string) => dir().file(`${name}.json`);

function makeModule() {
  const { app } = testAppContext({ at: T0 });
  return createCourseModule({
    app,
    facades: new ModuleFacades(),
    courses: new CourseJsonRepo(file('courses')),
    modules: new ModuleJsonRepo(file('modules')),
    lessons: new LessonJsonRepo(file('lessons')),
    steps: new StepJsonRepo(file('steps')),
  });
}

describe('createCourseModule', () => {
  it('dispatch: getCourse гостем читает курс с диска', async () => {
    await Bun.write(
      file('courses'),
      JSON.stringify([courseState('published')]),
    );
    const module = makeModule();

    const course = expectOk(
      await module.dispatch(
        GetCourseUcDef.command({ courseId: COURSE }),
        anonymous,
        testTrace(),
      ),
    );

    expect(course.uuid).toBe(COURSE);
    expect(course.status).toBe('published');
  });
});
