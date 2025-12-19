import { useEffect, useMemo, useState } from "react";
import { groupApi } from "../services/api";

export default function BalancePanel({
  users,
  groups,
  selectedGroupId,
  onGroupChange,
}) {
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [message, setMessage] = useState("");

  const fetchBalances = async (groupId) => {
    if (!groupId) return;
    setLoading(true);
    try {
      const data = await groupApi.balances(groupId);
      setBalances(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedGroupId) {
      fetchBalances(selectedGroupId);
    }
  }, [selectedGroupId]);

  const nameById = useMemo(() => {
    const map = {};
    users.forEach((u) => {
      map[u._id] = u.name;
    });
    return map;
  }, [users]);

  const netEntries = useMemo(() => {
    if (!balances?.net) return [];
    return Object.entries(balances.net).map(([userId, amount]) => ({
      userId,
      amount,
    }));
  }, [balances]);

  return (
    <section className="card">
      <h2 className="card-title">Group Balances</h2>
      <p className="muted" style={{ marginBottom: "0.6rem" }}>
        Step 4 – See who owes whom for a group. You can also record a settlement
        when someone actually pays.
      </p>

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

      <button
        className="button secondary"
        type="button"
        onClick={() => fetchBalances(selectedGroupId)}
        disabled={!selectedGroupId || loading}
        style={{ marginBottom: "0.6rem" }}
      >
        {loading ? "Refreshing..." : "Recompute balances"}
      </button>

      {!balances && <p className="muted">No balances yet.</p>}

      {message && (
        <p
          className="muted"
          style={{ marginBottom: "0.6rem", color: "#f97316" }}
        >
          {message}
        </p>
      )}

      {balances && (
        <div className="card-grid">
          <div>
            <h3 className="card-title">Net per user</h3>
            <div className="list">
              {netEntries.length === 0 && (
                <span className="muted">Nothing owed.</span>
              )}
              {netEntries.map(({ userId, amount }) => (
                <div key={userId} className="list-item row-between">
                  <span>{nameById[userId] || userId}</span>
                  <span
                    className="chip"
                    style={{
                      backgroundColor:
                        amount > 0
                          ? "#022c22"
                          : amount < 0
                          ? "#450a0a"
                          : "#020617",
                    }}
                  >
                    {amount > 0 ? "Gets" : amount < 0 ? "Owes" : "Settled"}
                    <span>₹{Math.abs(amount).toFixed(2)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="card-title">Simplified settlements</h3>
            <div className="list">
              {balances.settlements?.length === 0 && (
                <span className="muted">Everyone is settled up.</span>
              )}
              {balances.settlements?.map((s, idx) => (
                <div key={idx} className="list-item row-between">
                  <span>
                    <strong>{nameById[s.from] || s.from}</strong> pays{" "}
                    <strong>{nameById[s.to] || s.to}</strong>{" "}
                    <span className="badge">₹{s.amount.toFixed(2)}</span>
                  </span>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={
                      !selectedGroupId ||
                      actionId === `${s.from}-${s.to}-${s.amount}`
                    }
                    onClick={async () => {
                      if (!selectedGroupId) return;
                      const confirm = window.confirm(
                        "Mark this settlement as paid? This will create a settlement expense."
                      );
                      if (!confirm) return;

                      setMessage("");
                      const id = `${s.from}-${s.to}-${s.amount}`;
                      setActionId(id);
                      try {
                        await groupApi.settle(selectedGroupId, {
                          fromUserId: s.from,
                          toUserId: s.to,
                          amount: s.amount,
                        });
                        await fetchBalances(selectedGroupId);
                        setMessage("Settlement recorded as an expense.");
                      } catch (err) {
                        setMessage(
                          err?.response?.data?.message ||
                            "Failed to record settlement."
                        );
                      } finally {
                        setActionId(null);
                      }
                    }}
                  >
                    {actionId === `${s.from}-${s.to}-${s.amount}`
                      ? "Saving..."
                      : "Settle"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
