export type State = 'OUTREACH'|'INTENT_DETECTION'|'SLOT_COLLECTION'|'CONFIRMATION'|'ELIGIBILITY'|'ACTION'|'VERIFICATION'|'ESCALATED'|'COMPLETED'|'OPTED_OUT'
export const NEXT: Record<State, State[]> = {
  OUTREACH: ['INTENT_DETECTION'], SLOT_COLLECTION: ['INTENT_DETECTION'], CONFIRMATION: ['INTENT_DETECTION'],
  INTENT_DETECTION: ['SLOT_COLLECTION','CONFIRMATION','ELIGIBILITY','ESCALATED'], ELIGIBILITY: ['ACTION','ESCALATED'],
  ACTION: ['VERIFICATION'], VERIFICATION: ['COMPLETED','ESCALATED'], ESCALATED: ['OUTREACH','COMPLETED'], COMPLETED: [], OPTED_OUT: [],
}
/** Opt-out is allowed from any state and is terminal. */
export function transition(from: State, to: State): State {
  if (to !== 'OPTED_OUT' && !NEXT[from].includes(to)) throw new Error(`Invalid transition ${from} -> ${to}`)
  return to
}
