import test from "node:test";
import assert from "node:assert/strict";
import {clampBudget} from "../src/budget.js";

test("keeps allocations that are within the budget", () => {
  const input = [{category: "Venue", amount: 40}, {category: "Food", amount: 60}];
  assert.deepEqual(clampBudget(input, 100), input);
});

test("scales an over-budget split and preserves the cap", () => {
  const result = clampBudget([{category: "Venue", amount: 80}, {category: "Food", amount: 70}], 100);
  assert.deepEqual(result, [{category: "Venue", amount: 53}, {category: "Food", amount: 47}]);
  assert.equal(result.reduce((sum, item) => sum + item.amount, 0), 100);
});

test("normalizes invalid and negative allocations", () => {
  assert.deepEqual(clampBudget([
    {category: "Venue", amount: -12},
    {category: null, amount: "bad"},
  ], 100), [
    {category: "Venue", amount: 0},
    {category: "General", amount: 0},
  ]);
});
