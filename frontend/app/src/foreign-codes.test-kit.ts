import { type AnyUiModuleDef, CodeLoader, CodeLoaders } from 'dmg-ui';

/** Реестры кода модулей, которые в тестовом наборе не нужны. */
export class ForeignCodes {
  private constructor() {}

  /** Реестр модуля, чей код не нужен: загрузка любого экрана — бросок. */
  static of(module: AnyUiModuleDef): CodeLoaders {
    const absent = async (): Promise<never> => {
      throw new Error(`код модуля ${module.name} в этом наборе не нужен`);
    };
    return CodeLoaders.of(module, [
      ...module.screens.map((screen) => CodeLoader.screen(screen, absent)),
      ...(module.notifications ?? []).map((notification) =>
        CodeLoader.notification(notification, absent),
      ),
    ]);
  }
}
