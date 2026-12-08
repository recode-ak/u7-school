<!-- dmg-core docs gen — не править -->

# События — [Желания](index.md)

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="wish/confirmed"></a>Желание подтверждено `open-school/wish/wish/confirmed` | Анкета желания на курс завершена, желание подтверждено; менторам курса приходит уведомление UI `wishConfirmed`. | name: wish.wish.confirmed; payload: { userId: string (uuid) — Идентификатор пользователя-желающего; courseId: string (uuid) — Идентификатор курса, на который подтверждено желание } | ← Публикует: [Подтвердить желание по завершении анкеты](index.md#confirmWish)<br>← Уведомляется событием: [Желание подтверждено](../../openSchoolUi/courses/wishConfirmed.md)<br>← Перечитывается по событию: [Желание пройти курс](../../openSchoolUi/courses/courseWish.md) |
| <a id="wish/invited"></a>Желающий приглашён на поток `open-school/wish/wish/invited` | Открыт набор на поток, подходящий цели желания; желающему приходит уведомление UI `wishInvited` со ссылкой на экран приглашения. | name: wish.wish.invited | ← Публикует: [Пригласить желающих при открытии набора](index.md#inviteWishers)<br>← Уведомляется событием: [Открылся набор](../../openSchoolUi/courses/wishInvited.md) |
