/** One term of an uncertainty budget (same shape as apps/poltergeist-lab/src/oracle/types.ts). */
export interface BudgetTerm {
  readonly name: string;
  readonly share: number;
  readonly value: number;
  readonly uncertainty: number;
  readonly unit: string;
}
