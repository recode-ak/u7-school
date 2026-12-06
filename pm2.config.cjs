/**
 * PM2 Ecosystem Config — production-запуск u7-school-bot.
 *
 * Использование:
 *   pm2 start pm2.config.cjs --env production
 *   pm2 start pm2.config.cjs --env production --update-env
 *   pm2 stop    pm2.config.cjs
 *   pm2 restart pm2.config.cjs --update-env
 *   pm2 logs    u7-school-bot
 *   pm2 save
 *   pm2 startup  # автозапуск после перезагрузки
 */

module.exports = {
  apps: [
    {
      name: 'u7-school-bot',
      script: '/home/admin/.bun/bin/bun',
      args: 'run --env-file .env.production runners/u7-bot/src/main.ts',
      interpreter: 'none',
      cwd: __dirname,

      // ══ Окружение ══
      // Конфиг — только прод. По умолчанию тоже production: `--env-file` не
      // перезаписывает заданный процессу NODE_ENV, и запуск без
      // `--env production` молча шёл в development (D-DEBT-14, 0.10.0).
      env: {
        NODE_ENV: 'production',
      },
      env_production: {
        NODE_ENV: 'production',
      },

      // ══ Производительность ══
      instances: 1,
      exec_mode: 'fork', // т.к. Bun + Telegram не поддерживают кластеризацию

      // ══ Логирование ══
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: './logs/u7-school-bot-error.log',
      out_file: './logs/u7-school-bot-out.log',
      merge_logs: true,

      // ══ Поведение ══
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 5000,
      kill_timeout: 10_000,
      listen_timeout: 15_000,
      watch: false,
    },
  ],
};
