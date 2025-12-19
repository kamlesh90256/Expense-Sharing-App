import Group from "../models/Group.js";
import {
  computeGroupNetBalances,
  simplifyBalances,
} from "../services/balanceService.js";
import { createExpenseWithSplits } from "../services/expenseService.js";

export async function createGroup(req, res) {
  try {
    const group = await Group.create(req.body);
    res.status(201).json(group);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

export async function listGroups(req, res) {
  const groups = await Group.find().populate("members").lean();
  res.json(groups);
}

export async function getGroupBalances(req, res) {
  try {
    const { groupId } = req.params;
    const net = await computeGroupNetBalances(groupId);
    const settlements = simplifyBalances(net);

    res.json({ net, settlements });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

// Record a settlement as a special EXACT-type expense
// from: debtor (payer), to: creditor (receiver)
export async function recordSettlement(req, res) {
  try {
    const { groupId } = req.params;
    const { fromUserId, toUserId, amount } = req.body;

    const numericAmount = Number(amount);
    if (!fromUserId || !toUserId || !numericAmount) {
      return res
        .status(400)
        .json({ message: "fromUserId, toUserId and amount are required" });
    }

    const expense = await createExpenseWithSplits({
      description: "Settlement payment",
      amount: numericAmount,
      paidBy: fromUserId,
      groupId,
      splitType: "EXACT",
      exactSplits: [{ user: toUserId, amount: numericAmount }],
    });

    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}
