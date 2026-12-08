<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/viewStream"></a>
# Поток

Вид: Сторис (`story`) · id: `openSchoolUi/streams/viewStream` · поставщик: `dmg-ui`

Человек смотрит поток: описание, ментора, старт, студентов, отзывы и программу модуля; записывается, покидает учёбу, переходит к программе, а ментор запускает поток, завершает его и отправляет в архив.

## Вход

- Старт: [Карточка потока](streamCard.md)
- Уведомление [Студент покинул группу](studentGroupLeft.md), событие [Студент ушёл из группы студентов](../../events.md#open-school/stream/student/leftGroup) → [Карточка потока](streamCard.md)
- Уведомление [Студент покинул учёбу](studentLeft.md), событие [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned) → [Карточка потока](streamCard.md)
- Уведомление [Ты снят с учёбы](studentRemoved.md), событие [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned) → [Карточка потока](streamCard.md)
- Уведомление [Учёба стоит](studyStalled.md), событие [Студент не занимается](../../events.md#open-school/stream/student/inactivityWarning) → [Карточка потока](streamCard.md)
- Действие [⬅️ К потоку](../learning/streamProgram.md#openSchoolUi/learning/streamProgram/toStream) на экране [📖 Программа модуля](../learning/streamProgram.md) → [Карточка потока](streamCard.md)
- Действие [📋 Поток](../learning/studyHub.md#openSchoolUi/learning/studyHub/toStream) на экране [🎓 Моя учёба](../learning/studyHub.md) → [Карточка потока](streamCard.md)
- Действие [📋 Поток](../learning/studyProgress.md#openSchoolUi/learning/studyProgress/toStream) на экране [📊 Прогресс студента](../learning/studyProgress.md) → [Карточка потока](streamCard.md)
- Действие [Открыть поток](../mentoring/mentorStreams.md#openSchoolUi/mentoring/mentorStreams/open) на экране [📋 Мои потоки](../mentoring/mentorStreams.md) → [Карточка потока](streamCard.md)
- Действие [⬅️ К потоку](../peer-review/scopeReviews.md#openSchoolUi/peer-review/scopeReviews/toStream) на экране [💬 Отзывы потока](../peer-review/scopeReviews.md) → [Карточка потока](streamCard.md)
- Действие [⬅️ К потоку](enrollmentRequests.md#openSchoolUi/streams/enrollmentRequests/toStream) на экране [📨 Заявки](enrollmentRequests.md) → [Карточка потока](streamCard.md)
- Действие [⚠️ Снять с учёбы](removeCandidate.md#openSchoolUi/streams/removeCandidate/markAbandoned) на экране [🛑 Кандидат на снятие](removeCandidate.md) → [Карточка потока](streamCard.md)
- Действие [К потоку](removeCandidate.md#openSchoolUi/streams/removeCandidate/toStream) на экране [🛑 Кандидат на снятие](removeCandidate.md) → [Карточка потока](streamCard.md)
- Действие [Открыть поток](streamCatalog.md#openSchoolUi/streams/streamCatalog/open) на экране [📚 Потоки курсов](streamCatalog.md) → [Карточка потока](streamCard.md)
- Действие [📝 Создать поток](streamCreate.md#openSchoolUi/streams/streamCreate/create) на экране [📝 Новый поток](streamCreate.md) → [Карточка потока](streamCard.md)
- Действие [К потоку](streamEnroll.md#openSchoolUi/streams/streamEnroll/toStream) на экране [📝 Запись на поток](streamEnroll.md) → [Карточка потока](streamCard.md)
- Действие [К потоку](streamEnrolled.md#openSchoolUi/streams/streamEnrolled/toStream) на экране [✅ Запись прошла](streamEnrolled.md) → [Карточка потока](streamCard.md)
- Действие [К потоку](streamNext.md#openSchoolUi/streams/streamNext/toStream) на экране [🤔 Что дальше?](streamNext.md) → [Карточка потока](streamCard.md)
- Действие [📋 К потоку](streamNextChosen.md#openSchoolUi/streams/streamNextChosen/toStream) на экране [✅ Выбор записан](streamNextChosen.md) → [Карточка потока](streamCard.md)
- Действие [⬅️ К потоку](streamStudents.md#openSchoolUi/streams/streamStudents/toStream) на экране [👥 Студенты](streamStudents.md) → [Карточка потока](streamCard.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2fstreams_2fstreamCard["Карточка потока"]
  n_openSchoolUi_2fstreams_2fstreamDetails["📋 Детали потока"]
  n_openSchoolUi_2fstreams_2fstreamEdit["✏️ Изменить поток"]
  n_openSchoolUi_2fstreams_2fstreamLeft["🚪 Вы покинули учёбу"]
  n_openSchoolUi_2flearning_2fstreamProgram(["📖 Программа модуля"])
  n_openSchoolUi_2fmentoring_2fmentorStreams(["📋 Мои потоки"])
  n_openSchoolUi_2fpeer_2dreview_2fscopeReviews(["💬 Отзывы потока"])
  n_openSchoolUi_2fstreams_2fenrollmentRequests(["📨 Заявки"])
  n_openSchoolUi_2fstreams_2fstreamEnroll(["📝 Запись на поток"])
  n_openSchoolUi_2fstreams_2fstreamNext(["🤔 Что дальше?"])
  n_openSchoolUi_2fstreams_2fstreamStudents(["👥 Студенты"])
  n_openSchoolUi_2fstreams_2fstreamCard -->|"📖 Программа модуля"| n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2fstreams_2fstreamCard -->|"📋 Мои потоки"| n_openSchoolUi_2fmentoring_2fmentorStreams
  n_openSchoolUi_2fstreams_2fstreamCard -->|"💬 Отзывы"| n_openSchoolUi_2fpeer_2dreview_2fscopeReviews
  n_openSchoolUi_2fstreams_2fstreamCard -->|"📨 Заявки"| n_openSchoolUi_2fstreams_2fenrollmentRequests
  n_openSchoolUi_2fstreams_2fstreamCard -->|"📋 Детали"| n_openSchoolUi_2fstreams_2fstreamDetails
  n_openSchoolUi_2fstreams_2fstreamCard -->|"✏️ Изменить"| n_openSchoolUi_2fstreams_2fstreamEdit
  n_openSchoolUi_2fstreams_2fstreamCard -->|"📝 Записаться"| n_openSchoolUi_2fstreams_2fstreamEnroll
  n_openSchoolUi_2fstreams_2fstreamCard -->|"🚪 Покинуть учёбу"| n_openSchoolUi_2fstreams_2fstreamLeft
  n_openSchoolUi_2fstreams_2fstreamCard -->|"🤔 Что дальше?"| n_openSchoolUi_2fstreams_2fstreamNext
  n_openSchoolUi_2fstreams_2fstreamCard -->|"👥 Студенты"| n_openSchoolUi_2fstreams_2fstreamStudents
  n_openSchoolUi_2fstreams_2fstreamEdit -->|"🗑️ Убрать слово, ✏️ Описание, ✏️ Кодовое слово, ✏️ Дата старта, ⬅️ К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2fstreams_2fstreamLeft -->|"К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Узнай о потоке всё и запишись на него
- `callers`: user
- `goal`: чтобы решить, идти ли на поток, или управлять своим потоком
- `start`: openSchoolUi/streams/streamCard

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню из карточки потока или после ухода из него.",
    "exits": [
      {
        "screen": "openSchoolUi/streams/streamCard",
        "exit": "mainMenu"
      },
      {
        "screen": "openSchoolUi/streams/streamLeft",
        "exit": "mainMenu"
      }
    ],
    "after": "home"
  }
]
```

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studentGroupLeft",
    "screen": "openSchoolUi/streams/streamCard",
    "event": "open-school/stream/student/leftGroup"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studentLeft",
    "screen": "openSchoolUi/streams/streamCard",
    "event": "open-school/stream/student/abandoned"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studentRemoved",
    "screen": "openSchoolUi/streams/streamCard",
    "event": "open-school/stream/student/abandoned"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studyStalled",
    "screen": "openSchoolUi/streams/streamCard",
    "event": "open-school/stream/student/inactivityWarning"
  },
  {
    "via": "action",
    "from": "openSchoolUi/learning/streamProgram/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/learning/studyHub/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/learning/studyProgress/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/mentorStreams/open",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/peer-review/scopeReviews/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/enrollmentRequests/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/removeCandidate/markAbandoned",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/removeCandidate/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCatalog/open",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCreate/create",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamEnroll/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamEnrolled/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamNext/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamNextChosen/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamStudents/toStream",
    "screen": "openSchoolUi/streams/streamCard"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Карточка потока](streamCard.md)
- [📋 Детали потока](streamDetails.md)
- [✏️ Изменить поток](streamEdit.md)
- [🚪 Вы покинули учёбу](streamLeft.md)

#### Ведёт в сторис

- [Программа модуля](../learning/viewProgram.md)
- [Мои потоки](../mentoring/myStreams.md)
- [Отзывы потока](../peer-review/readScopeReviews.md)
- [Что дальше?](chooseNext.md)
- [Заявка в поток](decideEnrollmentRequest.md)
- [Запись на поток](enrollInStream.md)
- [Студенты потока](viewStreamStudents.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Моя учёба](../learning/myStudy.md)
- [Программа модуля](../learning/viewProgram.md)
- [Прогресс студента](../learning/viewStudentProgress.md)
- [Мои потоки](../mentoring/myStreams.md)
- [Отзывы потока](../peer-review/readScopeReviews.md)
- [Каталог потоков](browseStreams.md)
- [Что дальше?](chooseNext.md)
- [Заявка в поток](decideEnrollmentRequest.md)
- [Запись на поток](enrollInStream.md)
- [Управление потоком](manageStream.md)
- [Новый поток](newStream.md)
- [Студенты потока](viewStreamStudents.md)
