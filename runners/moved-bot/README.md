# Старый бот — «бот переехал»

Процесс старого бота `@u7_school_bot` после переезда платформы Open School на свой бот (D-DEBT-38, `docs/roadmap/debt/product.md`). На любое сообщение, кнопку и `/start` в личке — одно сообщение: бот переехал, почему, кнопка «Открыть новый бот»; ключ старой ссылки `?start=<ключ>` переносится на ссылку нового бота. В группах молчит. Данных не читает и не пишет.

- `src/moved-bot.ts` — `MovedBot`: апдейт → ответ (текст здесь же).
- `src/moved-bot-start.ts` — `MovedBotStart`: токены из окружения (совпадение — отказ) и причины отказа для лога без токена.
- `src/main.ts` — процесс: `OLD_BOT_TOKEN` (старый бот), `BOT_TOKEN` (новый, username — `getMe`), long polling.
- Запуск — pm2 `o-school-moved-bot` (`pm2.config.cjs`), окружение — `.env.production`.
- Снять: `pm2 delete o-school-moved-bot`, удалить каталог и app из `pm2.config.cjs` — критерий в записи D-DEBT-38.
