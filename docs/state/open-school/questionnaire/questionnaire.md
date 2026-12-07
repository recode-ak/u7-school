<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/questionnaire/questionnaire"></a>
# Анкета

Вид: Агрегат (`aggregate`) · id: `open-school/questionnaire/questionnaire` · поставщик: `dmg-core`

Анкета респондента: приглашение, заполнение вопросов, завершение или прерывание.

## Свойства

### `state`

```json
{
  "oneOf": [
    {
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
        "respondentId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор респондента"
        },
        "status": {
          "enum": [
            "invited",
            "in_progress",
            "completed",
            "abandoned"
          ],
          "type": "string",
          "description": "Статус анкеты"
        },
        "currentQuestionCode": {
          "anyOf": [
            {
              "type": "string",
              "minLength": 1
            },
            {
              "type": "null"
            }
          ],
          "description": "Код текущего вопроса; null — вопроса нет (приглашение или завершение)"
        },
        "answers": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "questionCode": {
                "type": "string",
                "minLength": 1,
                "description": "Код вопроса"
              },
              "answerCode": {
                "type": "string",
                "minLength": 1,
                "description": "Код ответа"
              },
              "answerText": {
                "type": "string",
                "minLength": 1,
                "description": "Текст свободного ответа"
              },
              "answeredAt": {
                "type": "integer",
                "minimum": 0,
                "description": "Время ответа"
              }
            },
            "required": [
              "questionCode",
              "answerCode",
              "answeredAt"
            ]
          },
          "description": "Полученные ответы",
          "sensitive": true
        },
        "ownerInfo": {
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {},
          "description": "Данные владельца анкеты; `courseId` — известный ключ, по нему модуль фильтрует, прочее модуль не толкует и передаёт как есть",
          "sensitive": true
        },
        "warnedAt": {
          "type": "integer",
          "minimum": 0,
          "description": "Когда отправлено предупреждение о простое"
        },
        "continueInvitedAt": {
          "type": "integer",
          "minimum": 0,
          "description": "Когда отправлено приглашение продолжить анкету"
        },
        "awaitingClarification": {
          "const": true,
          "description": "Ждётся уточнение к выбранному варианту текущего вопроса; ключа нет — шага нет"
        },
        "completedAt": {
          "anyOf": [
            {
              "type": "integer",
              "minimum": 0,
              "description": "Время завершения"
            },
            {
              "type": "null"
            }
          ],
          "description": "Когда анкета завершена; null — не завершена"
        },
        "abandonReason": {
          "enum": [
            "by_user",
            "timeout"
          ],
          "type": "string",
          "description": "Причина прерывания анкеты"
        },
        "kind": {
          "const": "standard",
          "description": "Вид анкеты: обычная"
        },
        "questionPool": {
          "type": "object",
          "properties": {
            "inviteText": {
              "type": "string",
              "description": "Текст приглашения к анкете"
            },
            "whyText": {
              "type": "string",
              "description": "Зачем анкета — пояснение респонденту"
            },
            "completionText": {
              "type": "string",
              "description": "Текст после завершения анкеты"
            },
            "questions": {
              "type": "array",
              "items": {
                "oneOf": [
                  {
                    "type": "object",
                    "properties": {
                      "question": {
                        "type": "string",
                        "minLength": 1,
                        "description": "Текст вопроса"
                      },
                      "questionCode": {
                        "type": "string",
                        "minLength": 1,
                        "description": "Код вопроса: уникален в пуле, на него ссылаются условия"
                      },
                      "type": {
                        "const": "choice",
                        "description": "Вид вопроса: с выбором"
                      },
                      "multiple": {
                        "type": "boolean",
                        "description": "Можно выбрать несколько вариантов"
                      },
                      "condition": {
                        "type": "object",
                        "properties": {
                          "questionCode": {
                            "type": "string",
                            "minLength": 1,
                            "description": "Код вопроса, от ответа на который зависит показ"
                          },
                          "answerCodes": {
                            "type": "array",
                            "items": {
                              "type": "string",
                              "minLength": 1
                            },
                            "minItems": 1,
                            "description": "Коды ответов, при любом из которых вопрос показывается"
                          }
                        },
                        "required": [
                          "questionCode",
                          "answerCodes"
                        ],
                        "description": "Условие показа; без него вопрос показывается всегда"
                      },
                      "answers": {
                        "type": "array",
                        "items": {
                          "type": "object",
                          "properties": {
                            "answer": {
                              "type": "string",
                              "minLength": 1,
                              "description": "Текст варианта ответа"
                            },
                            "answerCode": {
                              "type": "string",
                              "minLength": 1,
                              "description": "Код варианта ответа"
                            },
                            "withText": {
                              "type": "boolean",
                              "description": "Вариант требует уточнения: после выбора респондент по желанию пишет пояснение текстом"
                            }
                          },
                          "required": [
                            "answer",
                            "answerCode"
                          ]
                        },
                        "minItems": 1,
                        "description": "Варианты ответа"
                      }
                    },
                    "required": [
                      "question",
                      "questionCode",
                      "type",
                      "multiple",
                      "answers"
                    ]
                  },
                  {
                    "type": "object",
                    "properties": {
                      "question": {
                        "type": "string",
                        "minLength": 1,
                        "description": "Текст вопроса"
                      },
                      "questionCode": {
                        "type": "string",
                        "minLength": 1,
                        "description": "Код вопроса: уникален в пуле, на него ссылаются условия"
                      },
                      "type": {
                        "const": "text",
                        "description": "Вид вопроса: свободный ввод"
                      },
                      "condition": {
                        "type": "object",
                        "properties": {
                          "questionCode": {
                            "type": "string",
                            "minLength": 1,
                            "description": "Код вопроса, от ответа на который зависит показ"
                          },
                          "answerCodes": {
                            "type": "array",
                            "items": {
                              "type": "string",
                              "minLength": 1
                            },
                            "minItems": 1,
                            "description": "Коды ответов, при любом из которых вопрос показывается"
                          }
                        },
                        "required": [
                          "questionCode",
                          "answerCodes"
                        ],
                        "description": "Условие показа; без него вопрос показывается всегда"
                      }
                    },
                    "required": [
                      "question",
                      "questionCode",
                      "type"
                    ]
                  }
                ]
              },
              "minItems": 1,
              "description": "Вопросы анкеты в порядке показа"
            }
          },
          "required": [
            "questions"
          ],
          "description": "Пул вопросов обычной анкеты"
        }
      },
      "required": [
        "uuid",
        "createdAt",
        "updatedAt",
        "respondentId",
        "status",
        "currentQuestionCode",
        "answers",
        "ownerInfo",
        "completedAt",
        "kind",
        "questionPool"
      ]
    },
    {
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
        "respondentId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор респондента"
        },
        "status": {
          "enum": [
            "invited",
            "in_progress",
            "completed",
            "abandoned"
          ],
          "type": "string",
          "description": "Статус анкеты"
        },
        "currentQuestionCode": {
          "anyOf": [
            {
              "type": "string",
              "minLength": 1
            },
            {
              "type": "null"
            }
          ],
          "description": "Код текущего вопроса; null — вопроса нет (приглашение или завершение)"
        },
        "answers": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "questionCode": {
                "type": "string",
                "minLength": 1,
                "description": "Код вопроса"
              },
              "answerCode": {
                "type": "string",
                "minLength": 1,
                "description": "Код ответа"
              },
              "answerText": {
                "type": "string",
                "minLength": 1,
                "description": "Текст свободного ответа"
              },
              "answeredAt": {
                "type": "integer",
                "minimum": 0,
                "description": "Время ответа"
              }
            },
            "required": [
              "questionCode",
              "answerCode",
              "answeredAt"
            ]
          },
          "description": "Полученные ответы",
          "sensitive": true
        },
        "ownerInfo": {
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {},
          "description": "Данные владельца анкеты; `courseId` — известный ключ, по нему модуль фильтрует, прочее модуль не толкует и передаёт как есть",
          "sensitive": true
        },
        "warnedAt": {
          "type": "integer",
          "minimum": 0,
          "description": "Когда отправлено предупреждение о простое"
        },
        "continueInvitedAt": {
          "type": "integer",
          "minimum": 0,
          "description": "Когда отправлено приглашение продолжить анкету"
        },
        "awaitingClarification": {
          "const": true,
          "description": "Ждётся уточнение к выбранному варианту текущего вопроса; ключа нет — шага нет"
        },
        "completedAt": {
          "anyOf": [
            {
              "type": "integer",
              "minimum": 0,
              "description": "Время завершения"
            },
            {
              "type": "null"
            }
          ],
          "description": "Когда анкета завершена; null — не завершена"
        },
        "abandonReason": {
          "enum": [
            "by_user",
            "timeout"
          ],
          "type": "string",
          "description": "Причина прерывания анкеты"
        },
        "kind": {
          "const": "likert",
          "description": "Вид анкеты: likert"
        },
        "questionPool": {
          "type": "object",
          "properties": {
            "inviteText": {
              "type": "string",
              "description": "Текст приглашения к анкете"
            },
            "whyText": {
              "type": "string",
              "description": "Зачем анкета — пояснение респонденту"
            },
            "completionText": {
              "type": "string",
              "description": "Текст после завершения анкеты"
            },
            "questions": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "questionCode": {
                    "type": "string",
                    "minLength": 1,
                    "description": "Код вопроса: уникален в пуле"
                  },
                  "question": {
                    "type": "string",
                    "minLength": 1,
                    "description": "Текст вопроса"
                  },
                  "likertMapping": {
                    "type": "object",
                    "properties": {
                      "category": {
                        "type": "string",
                        "minLength": 1,
                        "description": "Категория навыка"
                      },
                      "subcategory": {
                        "type": "string",
                        "minLength": 1,
                        "description": "Подкатегория навыка"
                      },
                      "weight": {
                        "type": "number",
                        "description": "Вес вопроса в подкатегории"
                      }
                    },
                    "required": [
                      "category",
                      "subcategory",
                      "weight"
                    ],
                    "description": "Маппинг вопроса на метрику"
                  }
                },
                "required": [
                  "questionCode",
                  "question",
                  "likertMapping"
                ]
              },
              "minItems": 1,
              "description": "Вопросы likert-анкеты в порядке показа"
            }
          },
          "required": [
            "questions"
          ],
          "description": "Пул likert-вопросов"
        }
      },
      "required": [
        "uuid",
        "createdAt",
        "updatedAt",
        "respondentId",
        "status",
        "currentQuestionCode",
        "answers",
        "ownerInfo",
        "completedAt",
        "kind",
        "questionPool"
      ]
    }
  ],
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

### `statuses`

```json
{
  "invited": {
    "label": "Приглашена"
  },
  "in_progress": {
    "label": "Заполняется"
  },
  "completed": {
    "label": "Завершена"
  },
  "abandoned": {
    "label": "Прервана"
  }
}
```

### `transitions`

```json
{
  "start": {
    "from": [
      "invited"
    ],
    "to": "in_progress",
    "rejects": {
      "in_progress": "QUESTIONNAIRE_NOT_INVITED",
      "completed": "QUESTIONNAIRE_NOT_INVITED",
      "abandoned": "QUESTIONNAIRE_NOT_INVITED"
    }
  },
  "decline": {
    "from": [
      "invited"
    ],
    "to": "abandoned",
    "rejects": {
      "in_progress": "QUESTIONNAIRE_NOT_INVITED",
      "completed": "QUESTIONNAIRE_NOT_INVITED",
      "abandoned": "QUESTIONNAIRE_NOT_INVITED"
    }
  },
  "abandon": {
    "from": [
      "invited",
      "in_progress"
    ],
    "to": "abandoned",
    "rejects": {
      "completed": "QUESTIONNAIRE_NOT_ACTIVE",
      "abandoned": "QUESTIONNAIRE_NOT_ACTIVE"
    }
  },
  "complete": {
    "from": [
      "in_progress"
    ],
    "to": "completed",
    "rejects": {
      "invited": "QUESTIONNAIRE_NOT_IN_PROGRESS",
      "completed": "QUESTIONNAIRE_NOT_IN_PROGRESS",
      "abandoned": "QUESTIONNAIRE_NOT_IN_PROGRESS"
    }
  }
}
```

## Связи

### Входящие

#### Работает с агрегатом

- [Прервать анкету](abandon.md)
- [Ответить на вопрос анкеты](answer.md)
- [Отказаться от приглашения на анкету](declineInvite.md)
- [Получить анкету](getQuestionnaire.md)
- [Получить анкеты пользователя](getQuestionnairesByUser.md)
- [Получить анкету для респондента](getRespondentView.md)
- [Вернуться к предыдущему вопросу анкеты](goBack.md)
- [Оставить прежний ответ](keepAnswer.md)
- [Пригласить на likert-анкету](sendLikertInvite.md)
- [Пропустить уточнение к ответу](skipClarification.md)
- [Запустить анкету по приглашению](startByInvite.md)
- [Запустить анкету](startQuestionnaire.md)
- [Продолжение, предупреждение и закрытие брошенных анкет](index.md#open-school/questionnaire/sweepAbandonedQuestionnaires)

## Состав

| Вид | Узлов |
|---|---|
| [Событие](../../events.md#open-school/questionnaire) | 6 |
| [Ошибка](../../errors.md#open-school/questionnaire) | 9 |
