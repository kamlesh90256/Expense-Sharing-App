import { useEffect, useState } from "react";
import { expenseApi } from "../services/api";

const SPLIT_TYPES = ["EQUAL", "EXACT", "PERCENT"];

export default function ExpensePanel({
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
  const [exactSplits, setExactSplits] = useState([]); // [{ user, amount }]
  const [percentSplits, setPercentSplits] = useState([]); // [{ user, percent }]
  const [loading, setLoading] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (users.length > 0 && !paidBy) {
      setPaidBy(users[0]._id);
    }
  }, [users, paidBy]);

  useEffect(() => {
    // reset splits when type or group changes
    setExactSplits([]);
    setPercentSplits([]);
  }, [splitType, selectedGroupId]);

  const loadExpenses = async (groupId) => {
    if (!groupId) return;
    try {
      const data = await expenseApi.listByGroup(groupId);
      setExpenses(data);
    } catch (e) {
      // keep UX simple: just store a short message
      setError("Could not load expenses for this group.");
    }
  };

  useEffect(() => {
    if (selectedGroupId) {
      loadExpenses(selectedGroupId);
    }
  }, [selectedGroupId]);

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

    const payload = {
      description,
      amount: Number(amount),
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
    } finally {
      setLoading(false);
    }
  };

  const groupMembers =
    groups.find((g) => g._id === selectedGroupId)?.members || [];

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
              {users.map((u) => (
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
                const userId = m._id || m; // depending on populate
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
                  {exp.paidBy?.name || "Someone"} paid  0a 09 09 09 09
                  <strong>
                     09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09
                     09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09
                     09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09
                     09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09  09 09 09 09 09
                     09 09 09 09 09 09 09 09 09 09  09 09 09  09 09 09  09 09 09  09 09  09 09 09  09 09
                     09 09  09 09  09  09
                  </strong>
                   09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09 09  09 09 09 09 09 09 09  09 09 09  09 09
                   09  09  09  09  09  09  09  09  09  09  09  09  09  09  09  09  09  09  09  09  09
                   09  09  09  09
                </span>
              </div>
              <span className="badge">
                ₹{exp.amount.toFixed ? exp.amount.toFixed(2) : exp.amount}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
