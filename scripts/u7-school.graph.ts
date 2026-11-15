import { U7SchoolAppDef } from '@u7-scl/domain';
import type { GraphApp } from 'dmg-core/graph';

/** Вход команды `dmg-core graph` (D-96) и конфига проверок (D-97). */
export const U7SchoolGraph: GraphApp = { def: U7SchoolAppDef };

export default U7SchoolGraph;
