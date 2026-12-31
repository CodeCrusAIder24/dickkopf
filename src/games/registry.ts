/** Neue Spiele hier eintragen. Mehr ist nicht nötig: Auswahl, Bestwerte und Ende kommen von selbst. */
import type { GameDef } from './kit.ts'
import { climb } from './climb.ts'
import { catchGame } from './catch.ts'
import { run } from './run.ts'
export const GAMES: GameDef[] = [climb, catchGame, run]
