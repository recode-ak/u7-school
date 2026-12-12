# Старый бот — «бот переехал»

Процесс старого бота `@u7_school_bot` после переезда платформы Open School на свой бот (D-DEBT-38, `docs/roadmap/debt/product.md`). На любое сообщение, кнопку и `/start` в личке — одно сообщение: бот переехал, почему, кнопка «Открыть новый бот»; ключ старой ссылки `?start=<ключ>` переносится на ссылку нового бота. В группах молчит. Процесс данных не читает и не пишет; пишет только разовый скрипт `mark-unreached.ts` (ниже).

- `src/moved-bot.ts` — `MovedBot`: апдейт → ответ (текст здесь же).
- `src/moved-bot-start.ts` — `MovedBotStart`: токены из окружения (совпадение — отказ) и причины отказа для лога без токена.
- `src/main.ts` — процесс: `OLD_BOT_TOKEN` (старый бот), `BOT_TOKEN` (новый, username — `getMe`), long polling.
- Рассылка «бот переехал» всем пользователям — `runners/moved-bot/scripts/broadcast.ts` (`MovedAudience` — кому и в каком порядке, `MovedBroadcast` — темп и повторы, `TelegramMovedSender` — Bot API): только чтение `DB_DIR`, без `--send` — сухой прогон, `--from N` — продолжить с позиции; запуск на проде — шаг выкатки по «да» Нурболата (CHANGELOG, Migration).
- После рассылки: `MovedAudience` пропускает `directChannel: blocked` — после миграции D-DEBT-39 это все, кто не открыл новый бот, так что повторный `broadcast.ts` почти никому не напишет.
- «Написать не сможет» всем, кто не открыл новый бот (D-DEBT-39) — `runners/moved-bot/scripts/mark-unreached.ts` (`NewBotReach` — кого отметить по логу операций): без `--apply` — сухой прогон; с `--apply` — запись UC `setDirectChannel` через приложение (`@o-scl/assembly`), при остановленном боте; шаг выкатки по «да» Нурболата (CHANGELOG, Migration).
- Запуск — pm2 `o-school-moved-bot` (`pm2.config.cjs`), окружение — `.env.production`.
- Снять: `pm2 delete o-school-moved-bot`, удалить каталог и app из `pm2.config.cjs` — критерий в записи D-DEBT-38.
