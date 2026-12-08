<!-- dmg-core docs gen — не править -->

# Отзывы

Карта графа: что есть и кто с кем связан. Логики внутри узлов (ветвления, порядок проверок), значений (сроки, лимиты), текстов интерфейса, вызовов вне графа (скрипты) и тестов здесь нет — они в коде, путь — строка «Код:».

Вид: UI-модуль (`uiModule`) · id: `openSchoolUi/peer-review`

Отзывы студентов и менторов: написание отзывов в окнах кампаний.

Код: `platform/ui/src/peer-review/peer-review.ui-module.ts`

## Состав

| Вид | Узлов |
|---|---|
| Сторис | 2 |
| Экран | 5 |
| Уведомление | 3 |
| Действие экрана | 13 |

## Сторис

| Узел | Описание | Свойства |
|---|---|---|
| [Отзывы потока](readScopeReviews.md) `readScopeReviews` | Человек читает отзывы участников потока по одному — повод, кто кому и текст — и возвращается к потоку. | hint: Узнай, что участники потока пишут друг о друге; callers: user; goal: чтобы увидеть, как участники потока оценивают учёбу и друг друга; start: openSchoolUi/peer-review/scopeReviews |
| [Отзывы](writeReviews.md) `writeReviews` | Автор окна судьбы студента пишет отзывы адресатам: хаб кампаний, список адресатов, ввод текста и справка. | hint: Расскажи о менторе и одногруппниках, пока открыто окно отзывов; callers: user; goal: чтобы поделиться отзывом и помочь школе стать лучше; start: openSchoolUi/peer-review/reviewHub |

## Экран

| Узел | Описание | Свойства |
|---|---|---|
| [Окно отзывов](reviewCampaign.md) `reviewCampaign` | Кампания отзывов: прогресс автора и список адресатов, о ком можно написать. | hint: Выбери, о ком расскажешь, пока окно открыто; examples: student, unnamed, dropped, neverStarted, mentor, mentorDropped, closed, missing |
| [Как писать отзыв](reviewGuide.md) `reviewGuide` | Справка по отзыву: что и как писать. Действий нет. | hint: Короткие принципы честного и полезного отзыва; examples: default |
| [💬 Мои отзывы](reviewHub.md) `reviewHub` | Открытые окна отзывов автора: карточка на кампанию с прогрессом, листание страницами. | hint: Выбери окно и напиши отзыв, пока оно открыто; examples: empty, student, completed, mixed, unnamedSubject, paged |
| [Отзыв](reviewInput.md) `reviewInput` | Ввод отзыва адресату в окне кампании, в том числе перезапись прежнего текста. | hint: Напиши отзыв — его увидят адресат и участники потока; primary: write; examples: toPeer, toMentorCompleted, toMentorDropped, toMentorNeverStarted, mentorToStudent, rewrite, rewriteUnnamed, rewriteLong, closed, missing, noRecipient |
| [💬 Отзывы потока](scopeReviews.md) `scopeReviews` | Отзывы потока по одному: повод с потоком и сроком учёбы, дата, автор и адресат с ролью и статусом, листание. | hint: Прочитай, что участники потока написали друг о друге; examples: empty, toMentor, toClassmate, toStudent, unknownNames, longest |

## Уведомление

| Узел | Описание | Свойства |
|---|---|---|
| [Окно отзывов о подопечном](mentorInvited.md) `mentorInvited` | Ментору сообщают, что открыто окно отзывов о судьбе его подопечного в потоке. | examples: completed, left, noName |
| [Новый отзыв](reviewReceived.md) `reviewReceived` | Адресату сообщают, что о нём написали отзыв: автор и его роль; ссылка открывает карточку этого отзыва. | examples: classmate, student, mentor, noName |
| [Окно отзывов открыто](subjectInvited.md) `subjectInvited` | Студенту сообщают, что открыто окно отзывов о его судьбе в потоке. | examples: completed, dropped, neverStarted |
