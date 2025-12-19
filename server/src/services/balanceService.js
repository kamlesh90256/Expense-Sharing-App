import Expense from "../models/Expense.js";

// Build net balance per user within a group
// Positive => others owe this user, Negative => this user owes others
export async function computeGroupNetBalances(groupId) {
  const expenses = await Expense.find({ group: groupId }).lean();

  const net = {}; // userId -> number

  for (const exp of expenses) {
    // Paid amount: payer should get money back
    const payerId = String(exp.paidBy);
    net[payerId] = (net[payerId] || 0) + exp.amount;

    // Each split is what a user owes for this expense
    for (const s of exp.splits) {
      const uid = String(s.user);
      net[uid] = (net[uid] || 0) - s.amount;
    }
  }

  return net;
}

// Convert net balances into simplified transactions
// Greedy algorithm: match largest creditor with largest debtor
export function simplifyBalances(netBalances) {
  const debtors = [];
  const creditors = [];

  Object.entries(netBalances).forEach(([userId, amount]) => {
    const rounded = Math.round(amount * 100) / 100; // avoid float noise
    if (rounded < -0.01) {
      debtors.push({ userId, amount: -rounded }); // owes amount
    } else if (rounded > 0.01) {
      creditors.push({ userId, amount: rounded }); // to receive amount
    }
  });

  // Sort to make greedy deterministic
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const settlements = [];

  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    const payAmount = Math.min(debtor.amount, creditor.amount);

    settlements.push({
      from: debtor.userId,
      to: creditor.userId,
      amount: Math.round(payAmount * 100) / 100,
    });

    debtor.amount -= payAmount;
    creditor.amount -= payAmount;

    if (debtor.amount <= 0.01) i += 1;
    if (creditor.amount <= 0.01) j += 1;
  }

  return settlements;
}
