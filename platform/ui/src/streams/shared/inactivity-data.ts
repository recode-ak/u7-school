import * as v from 'valibot';

/**
 * Полные дни без активности: то же число, что считает домен
 * (`StudentAr.inactiveDays`) и Job бездействия. В уведомлении — на момент
 * события, на экране кандидата — на момент открытия: числа могут различаться.
 */
export const InactiveDays = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(0),
  v.description('Полных дней без активности студента'),
);

/** Название потока — как в карточке: уведомление и экран берут его из `GetStreamUcDef`. */
export const StreamTitle = v.pipe(v.string(), v.description('Название потока'));

/**
 * Имя студента необязательно: профиля может не быть, тогда поля нет, а
 * представление пишет «Студент» (потеря старого механизма — там были первые
 * 8 символов идентификатора).
 */
export const StudentName = v.optional(
  v.pipe(
    v.string(),
    v.description('Имя студента; профиль не найден — поля нет'),
  ),
);

/** Студенту уже отправляли предупреждения о бездействии — ментор видит это в уведомлении. */
export const WasWarned = v.pipe(
  v.boolean(),
  v.description('Студенту ранее отправляли предупреждения о бездействии'),
);

/** Поля экрана «Кандидат на снятие»: свежие дни, имя, название потока и права. */
export const RemoveCandidateFields = {
  streamTitle: StreamTitle,
  studentName: StudentName,
  days: InactiveDays,
  inProgress: v.pipe(
    v.boolean(),
    v.description('Студент учится сейчас — снимать есть кого'),
  ),
  canManage: v.pipe(
    v.boolean(),
    v.description('Человек управляет потоком: ментор или администратор'),
  ),
};

/** Идентификаторы и тексты примеров экрана кандидата и четырёх уведомлений. */
export const INACTIVITY_EXAMPLE = {
  streamId: 'e1a2b3c4-8888-4a5b-8c6d-7e8f90a1b208',
  studentId: 'e1a2b3c4-9999-4a5b-8c6d-7e8f90a1b209',
  streamTitle: 'Fullstack JavaScript — осень',
  studentName: 'Иван Студентов',
} as const;

/**
 * Худший случай длины названия потока: предел названия домен не задаёт,
 * поэтому представление обязано уложить текст в лимит сообщения (CH-01).
 */
export const LONG_STREAM_TITLE =
  'Fullstack JavaScript — осенний поток для начинающих с нуля: вечерняя группа, разбор домашних заданий и менторские созвоны каждую неделю';

/** Худший случай длины имени студента в примерах уведомлений (CH-01). */
export const LONG_STUDENT_NAME =
  'Абдуллаева-Кенжебаева Айгерим Сериккызы Младшая';
