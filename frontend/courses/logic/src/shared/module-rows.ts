import {
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import type { ModuleRowData } from '@u7-scl/ui';
import type { ReadPort } from 'dmg-ui';
import { CatalogTitle } from './catalog-title';

/** Чтения строки модуля — общие у карточек курса и этапа. */
type ModuleReads = {
  readonly reads: readonly [
    typeof GetModuleUcDef,
    typeof GetModuleSnapshotUcDef,
  ];
};

/**
 * Строки модулей уровня: название, число проектов и номер в программе.
 * Модуль, которого человеку не видно (чтение отказало или модуль скрыт),
 * строки не даёт, но и номер соседа не сдвигает: строка идёт со своим
 * номером в программе области, и он совпадает с «Модуль i/N» его карточки.
 */
export class ModuleRows {
  private constructor() {}

  /** Строки модулей `moduleIds` по порядку программы области. */
  static async of(
    moduleIds: readonly string[],
    read: ReadPort<ModuleReads>,
  ): Promise<ModuleRowData[]> {
    const rows: ModuleRowData[] = [];
    for (const [index, moduleId] of moduleIds.entries()) {
      const module = await read(GetModuleUcDef, { moduleId });
      if (!module.ok) continue;
      const snapshot = await read(GetModuleSnapshotUcDef, { moduleId });
      if (!snapshot.ok) continue;
      const number = index + 1;
      rows.push({
        number,
        title: module.value.title,
        label: CatalogTitle.numbered(number, module.value.title),
        childCount: snapshot.value.length,
        moduleId,
      });
    }
    return rows;
  }
}
