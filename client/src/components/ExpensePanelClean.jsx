import { useEffect, useState } from "react";
import { expenseApi } from "../services/api";

const SPLIT_TYPES = ["EQUAL", "EXACT", "PERCENT"];

export default function ExpensePanelClean({
  users,
  groups,
  selectedGroupId,
  onGroupChange,
  onExpenseCreated,
}) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [splitType, setSplitType] = useState("EQUAL");
  const [exactSplits, setExactSplits] = useState([]);
  const [percentSplits, setPercentSplits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setExactSplits([]);
    setPercentSplits([]);
  }, [splitType, selectedGroupId]);
  // Current group's members as stored on the group document
  const groupMembers =
    groups.find((g) => g._id === selectedGroupId)?.members || [];

  // Normalize to user IDs and user objects for the selected group
  const memberIds = groupMembers.map((m) =>
    typeof m === "string" ? m : m._id
  );
  const memberUsers = users.filter((u) => memberIds.includes(u._id));

  // Keep paidBy always one of the group members (or empty if none)
  useEffect(() => {
    if (!selectedGroupId) {
      setPaidBy("");
      return;
    }

    if (memberUsers.length === 0) {
      setPaidBy("");
      return;
    }

    setPaidBy((prev) =>
      prev && memberIds.includes(prev) ? prev : memberUsers[0]._id
    );
  }, [selectedGroupId, groups, users]);

  const loadExpenses = async (groupId) => {
    if (!groupId) return;
    try {
      const data = await expenseApi.listByGroup(groupId);
      setExpenses(data);
    } catch (e) {
      setError("Could not load expenses for this group.");
    }
  };

  useEffect(() => {
    if (selectedGroupId) {
      loadExpenses(selectedGroupId);
    }
  }, [selectedGroupId]);

  const ensureExactEntry = (userId) => {
    if (exactSplits.find((e) => e.user === userId)) return;
    setExactSplits((prev) => [...prev, { user: userId, amount: 0 }]);
  };

  const ensurePercentEntry = (userId) => {
    if (percentSplits.find((e) => e.user === userId)) return;
    setPercentSplits((prev) => [...prev, { user: userId, percent: 0 }]);
  };

  const updateExact = (userId, value) => {
    const v = Number(value) || 0;
    setExactSplits((prev) => {
      const existing = prev.find((e) => e.user === userId);
      if (!existing) return [...prev, { user: userId, amount: v }];
      return prev.map((e) => (e.user === userId ? { ...e, amount: v } : e));
    });
  };

  const updatePercent = (userId, value) => {
    const v = Number(value) || 0;
    setPercentSplits((prev) => {
      const existing = prev.find((e) => e.user === userId);
      if (!existing) return [...prev, { user: userId, percent: v }];
      return prev.map((e) => (e.user === userId ? { ...e, percent: v } : e));
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedGroupId) {
      setError("Please select a group first.");
      return;
    }
    if (!description || !amount || !paidBy) {
      setError("Please fill description, amount and payer.");
      return;
    }

    setError("");

    const numericAmount = Number(amount);

    if (splitType === "EXACT") {
      const totalExact = exactSplits.reduce(
        (sum, s) => sum + (Number(s.amount) || 0),
        0
      );
      if (Math.abs(totalExact - numericAmount) > 0.01) {
        setError(
          `Exact amounts (₹${totalExact.toFixed(
            2
          )}) must equal total amount (₹${numericAmount.toFixed(2)}).`
        );
        return;
      }
    }

    if (splitType === "PERCENT") {
      const totalPercent = percentSplits.reduce(
        (sum, s) => sum + (Number(s.percent) || 0),
        0
      );
      if (Math.abs(totalPercent - 100) > 0.01) {
        setError(
          `Percentages must sum to 100 (currently ${totalPercent.toFixed(0)}).`
        );
        return;
      }
    }

    const payload = {
      description,
      amount: numericAmount,
      paidBy,
      groupId: selectedGroupId,
      splitType,
    };

    if (splitType === "EXACT") {
      payload.exactSplits = exactSplits.filter((e) => e.amount > 0);
    }
    if (splitType === "PERCENT") {
      payload.percentSplits = percentSplits.filter((e) => e.percent > 0);
    }

    setLoading(true);
    try {
      await expenseApi.create(payload);
      setDescription("");
      setAmount("");
      setExactSplits([]);
      setPercentSplits([]);
      await onExpenseCreated();
      await loadExpenses(selectedGroupId);
    } catch (err) {
      const msg = err?.response?.data?.message || "Failed to save expense.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card">
      <h2 className="card-title">Add Expense</h2>
      <p className="muted" style={{ marginBottom: "0.6rem" }}>
        Step 3 – Pick a group, add an expense, and choose how you want to split
        it.
      </p>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label className="form-label">Group</label>
          <select
            className="form-select"
            value={selectedGroupId}
            onChange={(e) => onGroupChange(e.target.value)}
          >
            <option value="">Select group</option>
            {groups.map((g) => (
              <option key={g._id} value={g._id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="card-grid" style={{ marginBottom: "0.75rem" }}>
          <div className="form-field">
            <label className="form-label">Description</label>
            <input
              className="form-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Dinner at Baga"
            />
          </div>
          <div className="form-field">
            <label className="form-label">Total amount</label>
            <input
              className="form-input"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="card-grid" style={{ marginBottom: "0.75rem" }}>
          <div className="form-field">
            <label className="form-label">Paid by</label>
            <select
              className="form-select"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
            >
              {memberUsers.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Split type</label>
            <select
              className="form-select"
              value={splitType}
              onChange={(e) => setSplitType(e.target.value)}
            >
              {SPLIT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {splitType === "EQUAL" && (
          <p className="muted">
            For EQUAL split, the amount is divided equally among all group
            members.
          </p>
        )}

        {splitType === "EXACT" && (
          <div className="form-field">
            <label className="form-label">Exact amounts per member</label>
            <div className="list">
              {groupMembers.map((m) => {
                const userId = m._id || m;
                const user = users.find((u) => u._id === userId);
                ensureExactEntry(userId);
                const entry = exactSplits.find((e) => e.user === userId) || {
                  amount: 0,
                };
                return (
                  <div key={userId} className="list-item row-between">
                    <span>{user?.name || "Member"}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-input"
                      style={{ maxWidth: "120px" }}
                      value={entry.amount}
                      onChange={(e) => updateExact(userId, e.target.value)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {splitType === "PERCENT" && (
          <div className="form-field">
            <label className="form-label">
              Percent per member (must sum 100)
            </label>
            <div className="list">
              {groupMembers.map((m) => {
                const userId = m._id || m;
                const user = users.find((u) => u._id === userId);
                ensurePercentEntry(userId);
                const entry = percentSplits.find((e) => e.user === userId) || {
                  percent: 0,
                };
                return (
                  <div key={userId} className="list-item row-between">
                    <span>{user?.name || "Member"}</span>
                    <div className="stack-h">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        className="form-input"
                        style={{ maxWidth: "90px" }}
                        value={entry.percent}
                        onChange={(e) => updatePercent(userId, e.target.value)}
                      />
                      <span className="muted">%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button className="button" type="submit" disabled={loading}>
          {loading ? "Saving..." : "Save Expense"}
        </button>
      </form>

      {error && (
        <p className="muted" style={{ marginTop: "0.5rem", color: "#f97316" }}>
          {error}
        </p>
      )}

      <div className="list" style={{ marginTop: "0.9rem" }}>
        <h3 className="card-title">Recent expenses</h3>
        {!selectedGroupId && (
          <span className="muted">Select a group to see its expenses.</span>
        )}
        {selectedGroupId && expenses.length === 0 && (
          <span className="muted">No expenses for this group yet.</span>
        )}
        {expenses.map((exp) => (
          <div key={exp._id} className="list-item">
            <div className="row-between">
              <div className="stack-v">
                <span>{exp.description}</span>
                <span className="muted" style={{ fontSize: "0.75rem" }}>
                  {exp.paidBy?.name || "Someone"} paid{" "}
                  <strong>
                    ₹{exp.amount.toFixed ? exp.amount.toFixed(2) : exp.amount}
                  </strong>
                </span>
              </div>
              <span className="badge">{exp.splitType} split</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
