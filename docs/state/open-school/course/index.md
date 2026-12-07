<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course"></a>
# Курсы

Вид: Модуль (`module`) · id: `open-school/course` · поставщик: `dmg-core`

Def: `platform/domain/src/course/course.module.ts`

Курсы, модули, уроки и шаги учебного контента.

## Свойства

- `external`: false

## Связи

### Исходящие

#### Зависит от

- [Пользователи](../user/index.md)

### Входящие

#### Зависит от

- [Потоки](../stream/index.md)
- [Желания](../wish/index.md)

## Состав

| Вид | Узлов |
|---|---|
| Агрегат | 4 |
| UC | 17 |
| [Ошибка](../../errors.md#open-school/course) | 4 |

## Агрегат

| Узел | Описание | Свойства |
|---|---|---|
| [Курс](course.md) `course` | Курс: программа из модулей, разбитая на этапы; публикуется для записи. |  |
| [Урок](lesson.md) `lesson` | Урок курса: шаги одного модуля; публикуется вместе с проектом, архив — для снятых с обучения. |  |
| [Модуль](module.md) `module` | Модуль курса: проекты из уроков; публикуется для обучения, архив — для снятых с обучения. |  |
| [Шаг](step.md) `step` | Шаг урока: текст, код или файл; публикуется вместе с уроком, архив — для снятых с обучения. |  |

## UC

| Узел | Описание | Свойства |
|---|---|---|
| [Курс](getCourse.md) `getCourse` | Курс по идентификатору: программа из модулей и этапы, любого статуса. | exposed: false; type: query; callers: user, guest; personal: false |
| [Курс модуля](getCourseByModule.md) `getCourseByModule` | Курс, в программу которого входит модуль, любого статуса; модуль вне курсов — пусто. | exposed: false; type: query; callers: user, guest; personal: false |
| [Запись на курс](getCourseEnrollment.md) `getCourseEnrollment` | Доступен ли курс для записи и с какого модуля она начинается — для других модулей. | exposed: false; type: query; callers: system; personal: false |
| [Курсы, включающие модуль](getCoursesIncludingModule.md) `getCoursesIncludingModule` | Какие из переданных курсов включают модуль в свою программу, в том числе исторически, — для других модулей. | exposed: false; type: query; callers: system; personal: false |
| [Курсы, начинающиеся с модуля](getCoursesStartingWithModule.md) `getCoursesStartingWithModule` | Какие из переданных курсов начинаются с модуля: он стартовый в опубликованном курсе, и курс включает его, в том числе исторически, — для других модулей. | exposed: false; type: query; callers: system; personal: false |
| [Урок](getLesson.md) `getLesson` | Урок по идентификатору: неопубликованный виден автору и администратору модуля-владельца, остальным — отказ. | exposed: false; type: query; callers: user, guest; personal: false |
| [Модуль](getModule.md) `getModule` | Модуль по идентификатору: неопубликованный виден автору и администратору, остальным — отказ. | exposed: false; type: query; callers: user, guest; personal: false |
| [Запись на модуль](getModuleEnrollment.md) `getModuleEnrollment` | Входит ли модуль в программу опубликованного курса, на который можно записаться, — для других модулей. | exposed: false; type: query; callers: system; personal: false |
| [Место модуля в курсе](getModulePlace.md) `getModulePlace` | Место модуля в программе опубликованного курса: соседи по порядку и этап; модуль вне курсов — пусто. Система спрашивает следующий модуль для желания после выбора «учиться дальше». | exposed: false; type: query; callers: user, guest, system; personal: false |
| [Условие допуска к модулю](getModulePrerequisite.md) `getModulePrerequisite` | Допуск к записи на модуль: нужен ли пройденный предыдущий модуль курса и можно ли его определить — для других модулей. | exposed: false; type: query; callers: system; personal: false |
| [Снимок контента модуля](getModuleSnapshot.md) `getModuleSnapshot` | Дерево опубликованных проектов, уроков и шагов модуля на текущий момент — для других модулей. | exposed: false; type: query; callers: user, guest, system; personal: false |
| [Тот же модуль](getSameModules.md) `getSameModules` | Какие из переданных модулей исторически тот же модуль, что указанный, — для других модулей. | exposed: false; type: query; callers: system; personal: false |
| [Шаги снимка потока](getSnapshotSteps.md) `getSnapshotSteps` | Шаги по списку идентификаторов в порядке списка, любого статуса — для чтения материалов потока по снимку; отсутствующие пропускаются. | exposed: false; type: query; callers: system; personal: false |
| [Шаг](getStep.md) `getStep` | Шаг по идентификатору: опубликованный — администратору, автору модуля, ментору и автору (роль); неопубликованный — администратору и автору модуля, остальным — отказ. | exposed: false; type: query; callers: user, guest; personal: false |
| [Шаги уроков](getStepsByLessons.md) `getStepsByLessons` | Шаги уроков по порядку прохождения — для навигации по уроку; невидимые шаги пропускаются. | exposed: false; type: query; callers: user, guest; personal: false |
| [Курсы](listCourses.md) `listCourses` | Список курсов с фильтрами по статусу, автору и названию — с программой и этапами. | exposed: false; type: query; callers: user, guest; personal: false |
| [Модули](listModules.md) `listModules` | Список модулей с фильтрами по статусу, автору, названию и тегам — карточками без проектов. | exposed: false; type: query; callers: user, guest; personal: false |
