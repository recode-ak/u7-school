<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/viewProgram"></a>
# Программа модуля

Вид: Сторис (`story`) · id: `openSchoolUi/learning/viewProgram` · поставщик: `dmg-ui`

Человек читает программу модуля потока по уровням: проекты, уроки, шаги. Ментор видит тела всех шагов, студент записи — статусы и тела доступных шагов, прочие читатели — только заголовки. Студент с живой записью на текущем шаге начинает или продолжает занятие — шаг отмечают уже в нём («Моя учёба»).

## Вход

- Старт: [📖 Программа модуля](streamProgram.md)
- Действие [📖 Программа модуля](studyHub.md#openSchoolUi/learning/studyHub/toProgram) на экране [🎓 Моя учёба](studyHub.md) → [📖 Программа модуля](streamProgram.md)
- Действие [📖 Программа модуля](../streams/streamCard.md#openSchoolUi/streams/streamCard/program) на экране [Карточка потока](../streams/streamCard.md) → [📖 Программа модуля](streamProgram.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2flearning_2fprogramLesson["Урок программы"]
  n_openSchoolUi_2flearning_2fprogramProject["Проект программы"]
  n_openSchoolUi_2flearning_2fprogramStep["Шаг программы"]
  n_openSchoolUi_2flearning_2fstreamProgram["📖 Программа модуля"]
  n_openSchoolUi_2flearning_2fstudyHub(["🎓 Моя учёба"])
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2flearning_2fprogramLesson -->|"След. урок ▶️, ◀️ Пред. урок"| n_openSchoolUi_2flearning_2fprogramLesson
  n_openSchoolUi_2flearning_2fprogramLesson -->|"Открыть шаг, ▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fprogramStep
  n_openSchoolUi_2flearning_2fprogramLesson -->|"📖 К программе"| n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2flearning_2fprogramProject -->|"Открыть урок"| n_openSchoolUi_2flearning_2fprogramLesson
  n_openSchoolUi_2flearning_2fprogramProject -->|"След. проект ▶️, ◀️ Пред. проект"| n_openSchoolUi_2flearning_2fprogramProject
  n_openSchoolUi_2flearning_2fprogramProject -->|"▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fprogramStep
  n_openSchoolUi_2flearning_2fprogramProject -->|"📖 К программе"| n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2flearning_2fprogramStep -->|"📖 К уроку"| n_openSchoolUi_2flearning_2fprogramLesson
  n_openSchoolUi_2flearning_2fprogramStep -->|"След. шаг ▶️, ◀️ Пред. шаг, ▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fprogramStep
  n_openSchoolUi_2flearning_2fprogramStep -->|"📖 К программе"| n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2flearning_2fprogramStep -->|"🎓 Моя учёба"| n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2flearning_2fstreamProgram -->|"Открыть проект"| n_openSchoolUi_2flearning_2fprogramProject
  n_openSchoolUi_2flearning_2fstreamProgram -->|"▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fprogramStep
  n_openSchoolUi_2flearning_2fstreamProgram -->|"⬅️ К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Что учат в этом потоке: проекты, уроки и шаги модуля
- `callers`: user
- `goal`: чтобы понять, что и в каком порядке изучается в потоке, и войти в занятие с нужного шага
- `start`: openSchoolUi/learning/streamProgram
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "action",
    "from": "openSchoolUi/learning/studyHub/toProgram",
    "screen": "openSchoolUi/learning/streamProgram"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCard/program",
    "screen": "openSchoolUi/learning/streamProgram"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Урок программы](programLesson.md)
- [Проект программы](programProject.md)
- [Шаг программы](programStep.md)
- [📖 Программа модуля](streamProgram.md)

#### Ведёт в сторис

- [Поток](../streams/viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Поток](../streams/viewStream.md)
