import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { CourseModuleDef } from './contract';

// Единственный тест состава модуля (D-67): список UC и dependsOn.
describe('CourseModuleDef — состав', () => {
  it('17 UC, ER и Job нет, зависит от user', () => {
    const passport = normalize(CourseModuleDef);
    expect(passport).toMatchObject({
      dependsOn: ['user'],
      reactions: [],
      jobs: [],
    });
    // Порядок в паспорте не часть контракта: сверяем состав.
    expect([...passport.useCases].sort()).toEqual(
      [
        'getCourseEnrollment',
        'getModuleEnrollment',
        'getCoursesIncludingModule',
        'getSameModules',
        'getCoursesStartingWithModule',
        'getModulePrerequisite',
        'getModule',
        'listModules',
        'getLesson',
        'getStep',
        'getStepsByLessons',
        'getSnapshotSteps',
        'getModuleSnapshot',
        'getCourse',
        'listCourses',
        'getCourseByModule',
        'getModulePlace',
      ].sort(),
    );
  });
});
