import type { GameState } from '../../state';
import { searchEmployees as simSearchEmployees, hireEmployee as simHireEmployee } from '../../simulation';

/** Wrapper around simulation searchEmployees.  Adjusts budgets and
 * encapsulates the hiring logic in one module. */
export function searchEmployees(state: GameState, budget: number): void {
  simSearchEmployees(state, budget);
}

/** Wrapper around simulation hireEmployee. */
export function hireEmployee(state: GameState, id: string): void {
  simHireEmployee(state, id);
}