export interface BudgetItem {
  category: string;
  amount: number;
}

export function clampBudget(budgetList: BudgetItem[], maxBudget: number): BudgetItem[];
