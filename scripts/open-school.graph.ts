import { OpenSchoolAppDef } from '@u7-scl/domain';
import type { GraphApp } from 'dmg-core/graph';

/** Вход команды `dmg-core graph` (D-96) и конфига проверок (D-97). */
export const OpenSchoolGraph: GraphApp = { def: OpenSchoolAppDef };

export default OpenSchoolGraph;
