<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listOwnStudents"></a>
# Мои записи

Вид: UC (`useCase`) · id: `open-school/stream/listOwnStudents` · поставщик: `dmg-core` · открыт человеку

Все записи вызывающего с потоками: живая первой, затем свежие сверху; ушедшие и снятые тоже.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

_Полей нет._

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "student": {
        "type": "object",
        "properties": {
          "uuid": {
            "type": "string",
            "format": "uuid",
            "description": "Идентификатор сущности"
          },
          "createdAt": {
            "type": "integer",
            "minimum": 0,
            "description": "Время создания"
          },
          "updatedAt": {
            "type": "integer",
            "minimum": 0,
            "description": "Время изменения"
          },
          "version": {
            "type": "integer",
            "minimum": 0,
            "default": 0,
            "description": "Версия сущности (оптимистичная блокировка)"
          },
          "streamId": {
            "type": "string",
            "format": "uuid",
            "description": "Идентификатор потока"
          },
          "userId": {
            "type": "string",
            "format": "uuid",
            "description": "Идентификатор пользователя"
          },
          "enrolledAt": {
            "type": "integer",
            "minimum": 0,
            "description": "Время зачисления"
          },
          "activeSince": {
            "type": "integer",
            "minimum": 0,
            "description": "Время начала учёбы после одобрения заявки или возврата"
          },
          "status": {
            "enum": [
              "enrolled",
              "active",
              "abandoned",
              "advanced",
              "not_advanced",
              "unfinished",
              "requested",
              "declined"
            ],
            "type": "string",
            "description": "Статус студента: зачислен, учится, ушёл, исход модуля (пройден; пройден, но не освоен; не пройден), заявка в идущий поток или отклонённая заявка"
          },
          "declineReason": {
            "type": "string",
            "minLength": 1,
            "description": "Причина отклонения заявки: ставит ментор или администратор при отказе"
          },
          "abandonDetails": {
            "type": "object",
            "properties": {
              "who": {
                "enum": [
                  "self",
                  "mentor"
                ],
                "type": "string",
                "description": "инициатора ухода"
              },
              "cause": {
                "enum": [
                  "voluntary",
                  "inactivity",
                  "by_mentor"
                ],
                "type": "string",
                "description": "причины ухода"
              }
            },
            "required": [
              "who",
              "cause"
            ],
            "description": "Детали ухода студента"
          },
          "completionDetails": {
            "type": "object",
            "properties": {
              "nextPreference": {
                "enum": [
                  "wants_next",
                  "wants_repeat",
                  "undecided"
                ],
                "type": "string",
                "description": "пожелания о следующем шаге обучения"
              }
            },
            "required": [
              "nextPreference"
            ],
            "description": "Детали завершения модуля потока"
          },
          "completedAt": {
            "type": "integer",
            "minimum": 0,
            "description": "Время завершения модуля"
          },
          "currentStepId": {
            "type": "string",
            "format": "uuid",
            "description": "Идентификатор текущего шага"
          },
          "steps": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "stepId": {
                  "type": "string",
                  "format": "uuid",
                  "description": "Идентификатор шага"
                },
                "status": {
                  "enum": [
                    "issued",
                    "completed"
                  ],
                  "type": "string",
                  "description": "статуса прохождения шага"
                },
                "issuedAt": {
                  "type": "integer",
                  "minimum": 0,
                  "description": "Время выдачи шага"
                },
                "completedAt": {
                  "type": "integer",
                  "minimum": 0,
                  "description": "Время завершения шага"
                },
                "completionSource": {
                  "enum": [
                    "content_sync"
                  ],
                  "type": "string",
                  "description": "источника завершения шага"
                }
              },
              "required": [
                "stepId",
                "status",
                "issuedAt"
              ],
              "description": "Запись о прохождении шага студентом"
            },
            "description": "Шаги студента"
          },
          "session": {
            "type": "object",
            "properties": {
              "open": {
                "type": "object",
                "properties": {
                  "startedAt": {
                    "type": "integer",
                    "minimum": 0,
                    "description": "Время начала занятия"
                  },
                  "lastActionAt": {
                    "type": "integer",
                    "minimum": 0,
                    "description": "Время последнего действия в занятии"
                  },
                  "idleMinutes": {
                    "type": "integer",
                    "description": "Минут без действий до автозакрытия"
                  }
                },
                "required": [
                  "startedAt",
                  "lastActionAt",
                  "idleMinutes"
                ],
                "description": "Открытое занятие живой записи"
              },
              "last": {
                "type": "object",
                "properties": {
                  "startedAt": {
                    "type": "integer",
                    "minimum": 0,
                    "description": "Время начала занятия"
                  },
                  "endedAt": {
                    "type": "integer",
                    "minimum": 0,
                    "description": "Время окончания занятия"
                  },
                  "closedBy": {
                    "enum": [
                      "self",
                      "timeout",
                      "program_end",
                      "record_closed",
                      "reconstructed"
                    ],
                    "type": "string",
                    "description": "Кто закрыл занятие"
                  },
                  "returned": {
                    "type": "boolean",
                    "description": "занятие возвращалось после автозакрытия"
                  },
                  "durationMinutes": {
                    "type": "integer",
                    "description": "Полных минут занятия"
                  },
                  "steps": {
                    "type": "integer",
                    "description": "Шагов, отмеченных студентом в занятии"
                  },
                  "idleMinutes": {
                    "type": "integer",
                    "description": "Снимок таймера занятия"
                  }
                },
                "required": [
                  "startedAt",
                  "endedAt",
                  "closedBy",
                  "returned",
                  "durationMinutes",
                  "steps",
                  "idleMinutes"
                ],
                "description": "Последнее закрытое занятие с итогом"
              },
              "returnableUntil": {
                "type": "integer",
                "minimum": 0,
                "description": "Время до которого последнее занятие можно вернуть"
              }
            },
            "required": [],
            "description": "Занятие студента: открытое, последнее закрытое, возврат"
          },
          "outcome": {
            "type": "object",
            "properties": {
              "category": {
                "enum": [
                  "completed",
                  "abandoned",
                  "in_progress",
                  "requested",
                  "declined"
                ],
                "type": "string",
                "description": "категории исхода студента"
              },
              "signs": {
                "type": "array",
                "items": {
                  "enum": [
                    "passed",
                    "not_mastered",
                    "unfinished",
                    "never_started",
                    "left_voluntarily",
                    "removed_by_mentor"
                  ],
                  "type": "string",
                  "description": "признака исхода студента"
                },
                "description": "Признаки исхода: завершения или ухода"
              }
            },
            "required": [
              "category",
              "signs"
            ],
            "description": "Категория и признаки исхода студента"
          },
          "inProgress": {
            "type": "boolean",
            "description": "студент учится или только зачислен"
          },
          "enrolled": {
            "type": "boolean",
            "description": "студент зачислен и ещё не начал учиться"
          },
          "neverStarted": {
            "type": "boolean",
            "description": "выбывший студент не завершил ни одного шага"
          },
          "passed": {
            "type": "boolean",
            "description": "студент прошёл модуль (advanced)"
          }
        },
        "required": [
          "uuid",
          "createdAt",
          "updatedAt",
          "streamId",
          "userId",
          "enrolledAt",
          "status",
          "currentStepId",
          "steps",
          "session",
          "outcome",
          "inProgress",
          "enrolled",
          "neverStarted",
          "passed"
        ],
        "description": "Запись вызывающего"
      },
      "stream": {
        "type": "object",
        "properties": {
          "uuid": {
            "type": "string",
            "format": "uuid",
            "description": "Идентификатор сущности"
          },
          "createdAt": {
            "type": "integer",
            "minimum": 0,
            "description": "Время создания"
          },
          "updatedAt": {
            "type": "integer",
            "minimum": 0,
            "description": "Время изменения"
          },
          "version": {
            "type": "integer",
            "minimum": 0,
            "default": 0,
            "description": "Версия сущности (оптимистичная блокировка)"
          },
          "schoolId": {
            "type": "string",
            "format": "uuid",
            "description": "Идентификатор школы"
          },
          "mentorId": {
            "type": "string",
            "format": "uuid",
            "description": "Идентификатор ментора потока"
          },
          "moduleId": {
            "type": "string",
            "format": "uuid",
            "description": "Идентификатор модуля потока"
          },
          "title": {
            "type": "string",
            "title": "Название потока",
            "hint": "Так поток увидят студенты в каталоге",
            "examples": [
              "Fullstack JavaScript — зима"
            ],
            "description": "Заголовок потока"
          },
          "description": {
            "type": "string",
            "title": "Описание",
            "hint": "О чём поток и что в нём происходит",
            "description": "Описание потока"
          },
          "startDate": {
            "type": "integer",
            "minimum": 0,
            "description": "Время начала потока",
            "title": "Дата и время старта",
            "hint": "Когда первое занятие — по времени школы",
            "examples": [
              "05.12.2026 19:00"
            ]
          },
          "venue": {
            "type": "string",
            "title": "Место",
            "hint": "Адрес или ссылка на встречу. Увидят студенты при записи и в теме потока",
            "examples": [
              "ул. Щукина, 5"
            ],
            "description": "Место встречи потока: адрес или ссылка; нет — не указано"
          },
          "status": {
            "enum": [
              "enrollment",
              "active",
              "completed",
              "archived"
            ],
            "type": "string",
            "description": "Статус потока: набор, идёт, завершён, в архиве"
          },
          "goal": {
            "type": "string",
            "title": "Цель",
            "hint": "Чего достигнет студент",
            "description": "Цель обучения"
          },
          "result": {
            "type": "string",
            "title": "Результат",
            "hint": "Что студент получит на выходе",
            "description": "Результат обучения"
          },
          "rules": {
            "type": "string",
            "title": "Правила",
            "hint": "Как проходит обучение",
            "description": "Правила прохождения"
          },
          "additional": {
            "type": "string",
            "title": "Дополнительно",
            "hint": "Всё, что не вошло выше",
            "description": "Дополнительные материалы"
          },
          "targetAudience": {
            "type": "string",
            "title": "Аудитория",
            "hint": "Для кого поток",
            "description": "Целевая аудитория"
          },
          "completedAt": {
            "type": "integer",
            "minimum": 0,
            "description": "Время завершения потока"
          },
          "enrollmentKeyChangedAt": {
            "type": "integer",
            "minimum": 0,
            "description": "Время последней смены кодового слова"
          },
          "contentSnapshot": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "projectId": {
                  "type": "string",
                  "format": "uuid",
                  "description": "Идентификатор проекта"
                },
                "projectTitle": {
                  "type": "string",
                  "minLength": 1,
                  "description": "Заголовок проекта"
                },
                "lessons": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "lessonId": {
                        "type": "string",
                        "format": "uuid",
                        "description": "Идентификатор урока"
                      },
                      "lessonTitle": {
                        "type": "string",
                        "minLength": 1,
                        "description": "Заголовок урока"
                      },
                      "stepIds": {
                        "type": "array",
                        "items": {
                          "type": "string",
                          "format": "uuid"
                        },
                        "description": "Шаги урока по порядку"
                      }
                    },
                    "required": [
                      "lessonId",
                      "lessonTitle",
                      "stepIds"
                    ]
                  },
                  "description": "Уроки проекта по порядку"
                }
              },
              "required": [
                "projectId",
                "projectTitle",
                "lessons"
              ]
            },
            "description": "Снимок контента модуля на момент создания потока"
          },
          "requiresEnrollmentKey": {
            "type": "boolean",
            "description": "Для зачисления нужно кодовое слово"
          }
        },
        "required": [
          "uuid",
          "createdAt",
          "updatedAt",
          "schoolId",
          "mentorId",
          "moduleId",
          "title",
          "description",
          "startDate",
          "status",
          "contentSnapshot",
          "requiresEnrollmentKey"
        ],
        "description": "Поток записи"
      }
    },
    "required": [
      "student"
    ]
  },
  "description": "Записи вызывающего с потоками",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Читает UC

- [Главное меню](../../openSchoolUi/home/homeMenu.md)
- [🎓 Моя учёба](../../openSchoolUi/learning/studyHub.md)
