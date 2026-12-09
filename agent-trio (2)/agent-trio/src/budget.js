/** @typedef {{category: string; amount: number}} BudgetItem */

/** @param {BudgetItem[]} budgetList @param {number} maxBudget @returns {BudgetItem[]} */
export function clampBudget(budgetList, maxBudget) {
  const clean = budgetList.map(b => ({
    category: String(b.category ?? "General"),
    amount: Math.max(0, Math.round(Number(b.amount) || 0)),
  }));
  const total = clean.reduce((sum, item) => sum + item.amount, 0);
  if (total <= maxBudget || total === 0) return clean;

  const ratio = maxBudget / total;
  let running = 0;
  return clean.map((item, index) => {
    if (index === clean.length - 1) return {...item, amount: Math.max(0, maxBudget - running)};
    const scaled = Math.floor(item.amount * ratio);
    running += scaled;
    return {...item, amount: scaled};
  });
}
