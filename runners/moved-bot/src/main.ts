import { Api, Bot, GrammyError, InlineKeyboard } from 'grammy';
import { MovedBot } from './moved-bot';

/**
 * Процесс старого бота `@u7_school_bot` (D-DEBT-38): на любое действие в
 * личке — «бот переехал». Окружение — `.env.production` основного бота:
 * `OLD_BOT_TOKEN` — токен старого бота, `BOT_TOKEN` — нового (его username
 * берётся из `getMe`). Приём апдейтов — long polling: `bot.start` снимает
 * вебхук старого токена сам. Снять — `pm2 delete o-school-moved-bot`,
 * удалить каталог и строку `pm2.config.cjs`.
 */
const oldToken = process.env.OLD_BOT_TOKEN;
const newToken = process.env.BOT_TOKEN;
if (!oldToken || !newToken) {
  throw new Error('OLD_BOT_TOKEN и BOT_TOKEN обязательны');
}
// Polling на токене нового бота снял бы его вебхук — основной бот оглох бы.
if (oldToken === newToken) {
  throw new Error(
    'OLD_BOT_TOKEN совпадает с BOT_TOKEN — нужен токен старого бота',
  );
}

/** Причина отказа без данных человека: код и описание Telegram. */
const failure = (error: unknown): string =>
  error instanceof GrammyError
    ? `${error.error_code} ${error.description}`
    : 'ошибка транспорта';

const target = await new Api(newToken).getMe();
const moved = new MovedBot({ username: target.username });
const bot = new Bot(oldToken);

bot.use(async (ctx) => {
  const reply = moved.reply(ctx.update);
  if (reply === undefined) return;
  if (reply.press !== undefined) {
    await ctx.api
      .answerCallbackQuery(reply.press.id, { text: reply.press.notice })
      .catch((error) => console.warn(`moved-bot: нажатие — ${failure(error)}`));
  }
  await ctx.api.sendMessage(reply.chatId, reply.text, {
    reply_markup: new InlineKeyboard().url(reply.button.text, reply.button.url),
  });
});
// Человек заблокировал старый бот и т. п. — строка в лог, процесс живёт.
bot.catch((err) => console.warn(`moved-bot: ответ — ${failure(err.error)}`));

process.once('SIGINT', () => void bot.stop());
process.once('SIGTERM', () => void bot.stop());

await bot.start({
  allowed_updates: ['message', 'edited_message', 'callback_query'],
  onStart: (me) =>
    console.info(`moved-bot: @${me.username} → @${target.username}, polling`),
});
