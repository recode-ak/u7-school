import { Routes } from './routes';

/**
 * Готовые кнопки для кросс-контроллерной навигации.
 * Строятся на базе `Routes` — «адреса» здесь не дублируются.
 *
 * Использование:
 *   rows.push([buttons.mainMenu()]);
 *   rows.push([buttons.mainMenu('🔙 Назад')]); // кастомный текст
 */
export const buttons = {
  /**
   * Кнопка «↩️ Главное меню».
   *
   * @param text — переопределить подпись (по умолчанию «↩️ Главное меню»)
   */
  mainMenu: (text?: string) => ({
    text: text ?? '↩️ Главное меню',
    code: Routes.app.mainMenu,
  }),

  /**
   * Кнопка «⬅️ Назад в школу» (возврат в хаб школы).
   *
   * @param text — переопределить подпись (по умолчанию «⬅️ Назад в школу»)
   */
  backToSchool: (text?: string) => ({
    text: text ?? '⬅️ Назад в школу',
    code: Routes.school.hub,
  }),
} as const;
