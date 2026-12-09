import { ListOwnStudentsUcDef } from '@u7-scl/domain/stream/contract';
import {
  CourseCardScreenDef,
  type HomeMenuScreenDef,
  MentorStreamsScreenDef,
  ProfileScreenDef,
  SchoolHubScreenDef,
  StudyHubScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  type LocalFns,
  ScreenCode,
  type StateOf,
} from 'dmg-ui';
import type { HomeSubject } from '../home-subject.types';

type Screen = typeof HomeMenuScreenDef;

/**
 * Код «Главного меню»: данные — имя субъекта и признак записей студента
 * (`listOwnStudents`, одно чтение). Отказ чтения скрывает только «Моя
 * учёба». «Менторинг» — по субъекту: ментор школы или админ; это показ, а
 * не защита — права на потоки проверяет UC. Имя временное — в приветствие
 * не идёт, вместо него признак `nameMissing`. Субъекта нет — состав гостя.
 *
 * @see ./home-menu.scode.test.ts
 */
export class HomeMenuScreenCode extends ScreenCode<Screen, HomeSubject> {
  override readonly locals: Partial<LocalFns<Screen>> = {
    help: (state: StateOf<Screen>): StateOf<Screen> => ({ help: !state.help }),
  };

  override readonly actions: Partial<ActionSteps<Screen, HomeSubject>> = {
    school: { done: () => SchoolHubScreenDef.at({}) },
    courses: { done: () => CourseCardScreenDef.at({}) },
    study: { done: () => StudyHubScreenDef.at({}) },
    mentoring: { done: () => MentorStreamsScreenDef.at({}) },
    profile: { done: () => ProfileScreenDef.at({}) },
  };

  override readonly availability: Partial<
    AvailabilityFns<Screen, HomeSubject>
  > = {
    study: ({ data }) =>
      data.hasStudy ? Availability.yes() : Availability.hidden(),
    mentoring: ({ subject }) =>
      subject !== undefined && (subject.isSchoolMentor() || subject.isAdmin())
        ? Availability.yes()
        : Availability.hidden(),
  };

  override async load({
    read,
    context,
  }: LoadContext<Screen, HomeSubject>): Promise<
    Result<DataOf<Screen>, DomainError>
  > {
    const own = await read(ListOwnStudentsUcDef, {});
    const subject = context.subject;
    const nameMissing = subject?.isNameDefault() ?? false;
    return ok({
      name: nameMissing ? '' : (subject?.view().name ?? ''),
      hasStudy: own.ok && own.value.length > 0,
      nameMissing,
    });
  }

  override initialState(): StateOf<Screen> {
    return { help: false };
  }
}
