<!-- dmg-core docs gen — не править -->

# 🎓 Учёба

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileStudy`

Участия человека в потоках: исход, даты, шаги и время на шагах; итоги — в учёбе с какого дня, последнее занятие, дней занятий и ритм по неделям (от четырёх недель). Показано до десяти потоков, остальные — числом. Дата ухода не хранится, поэтому у ушедшего конца участия нет. Чтение одно, обязательное: отказ — отказ экрана.

Код: `platform/ui/src/profile/view-profile/profile-study.screen.ts`, `frontend/profile/logic/src/view-profile/profile-study.scode.ts`, `frontend/profile/chat/src/view-profile/profile-study.view.ts`

## Связи

- → Читает UC: [Учёба человека](../../open-school/stream/getUserStudy.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [🎓 Учёба](profile.md#study)

## Свойства

- `hint`: Где и как человек учился
- `examples`: full, minimal, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чья учёба показана |
