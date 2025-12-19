import Expense from "../models/Expense.js";
import Group from "../models/Group.js";

// Build per-user shares for an expense depending on split type
export async function createExpenseWithSplits({
  description,
  amount,
  paidBy,
  groupId,
  splitType,
  exactSplits, // [{ user, amount }]
  percentSplits, // [{ user, percent }]
}) {
  if (amount <= 0) {
    throw new Error("Amount must be positive");
  }

  const group = await Group.findById(groupId).lean();
  if (!group) throw new Error("Group not found");

  const memberIds = group.members.map((id) => String(id));

  // Payer must belong to the group
  if (!memberIds.includes(String(paidBy))) {
    throw new Error("Payer must be a member of the group");
  }

  let splits = [];

  if (splitType === "EQUAL") {
    const share = amount / group.members.length;
    splits = group.members.map((uid) => ({ user: uid, amount: share }));
  } else if (splitType === "EXACT") {
    if (!exactSplits || exactSplits.length === 0) {
      throw new Error("Exact splits required for EXACT type");
    }
    const total = exactSplits.reduce((sum, s) => sum + s.amount, 0);
    if (Math.abs(total - amount) > 0.01) {
      throw new Error("Exact split amounts must sum to total amount");
    }
    // All split users must be members of the group
    for (const s of exactSplits) {
      if (!memberIds.includes(String(s.user))) {
        throw new Error("All split users must be members of the group");
      }
    }
    splits = exactSplits.map((s) => ({ user: s.user, amount: s.amount }));
  } else if (splitType === "PERCENT") {
    if (!percentSplits || percentSplits.length === 0) {
      throw new Error("Percent splits required for PERCENT type");
    }
    const totalPercent = percentSplits.reduce((sum, s) => sum + s.percent, 0);
    if (Math.abs(totalPercent - 100) > 0.01) {
      throw new Error("Percent splits must sum to 100");
    }
    // All split users must be members of the group
    for (const s of percentSplits) {
      if (!memberIds.includes(String(s.user))) {
        throw new Error("All split users must be members of the group");
      }
    }
    splits = percentSplits.map((s) => ({
      user: s.user,
      amount: (amount * s.percent) / 100,
    }));
  } else {
    throw new Error("Invalid split type");
  }

  const expense = await Expense.create({
    description,
    amount,
    paidBy,
    group: groupId,
    splitType,
    splits,
  });

  return expense;
}
