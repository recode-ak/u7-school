import type { CourseView } from '@u7-scl/domain/course/contract';
import { ListPlace } from '@u7-scl/fe-app';
import type { PlaceData } from '@u7-scl/ui';

/**
 * Опубликованный каталог курсов: порядок списка и место курса в нём.
 * Список задан целиком — позиция и соседи курса считаются только по нему;
 * курса в списке нет, и места у него нет: он открыт по адресу.
 */
export class PublishedCatalog {
  private constructor(private readonly courses: readonly CourseView[]) {}

  /** Каталог в порядке показа — ответ `listCourses` как есть. */
  static of(courses: readonly CourseView[]): PublishedCatalog {
    return new PublishedCatalog(courses);
  }

  /** Первый курс каталога — вход карточки курса без адреса. */
  get first(): CourseView | undefined {
    return this.courses[0];
  }

  /** Курс каталога по id; курса в списке нет — `undefined`. */
  course(courseId: string): CourseView | undefined {
    return this.courses.find((course) => course.uuid === courseId);
  }

  /** Место курса в каталоге; курса в списке нет — `undefined`. */
  place(courseId: string): PlaceData | undefined {
    const ids = this.courses.map((course) => course.uuid);
    const index = ids.indexOf(courseId);
    return index === -1 ? undefined : ListPlace.of(ids, index);
  }
}
