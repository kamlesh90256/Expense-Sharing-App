import Expense from "../models/Expense.js";
import { createExpenseWithSplits } from "../services/expenseService.js";

export async function createExpense(req, res) {
  try {
    const expense = await createExpenseWithSplits(req.body);
    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

export async function listGroupExpenses(req, res) {
  const { groupId } = req.params;
  const expenses = await Expense.find({ group: groupId })
    .populate("paidBy")
    .populate("splits.user")
    .lean();
  res.json(expenses);
}
