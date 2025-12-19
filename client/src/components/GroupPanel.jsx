import { useState } from "react";
import { groupApi } from "../services/api";

export default function GroupPanel({ users, groups, onCreated }) {
  const [name, setName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [loading, setLoading] = useState(false);

  const toggleMember = (id) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || selectedMembers.length === 0) return;
    setLoading(true);
    try {
      await groupApi.create({ name, members: selectedMembers });
      setName("");
      setSelectedMembers([]);
      await onCreated();
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card">
      <h2 className="card-title">Groups</h2>
      <p className="muted" style={{ marginBottom: "0.6rem" }}>
        Step 2 – Create a group using existing users, then add expenses for that
        group.
      </p>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label className="form-label">Group name</label>
          <input
            className="form-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Goa Trip"
          />
        </div>

        <div className="form-field">
          <label className="form-label">Members</label>
          <div className="list">
            {users.length === 0 && (
              <span className="muted">Create some users first.</span>
            )}
            {users.map((u) => {
              const selected = selectedMembers.includes(u._id);
              return (
                <button
                  key={u._id}
                  type="button"
                  className="list-item row-between"
                  onClick={() => toggleMember(u._id)}
                  style={{
                    borderColor: selected ? "#22c55e" : undefined,
                  }}
                >
                  <span>{u.name}</span>
                  {selected && <span className="badge">Selected</span>}
                </button>
              );
            })}
          </div>
        </div>

        <button className="button" type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create Group"}
        </button>
      </form>

      <div className="list" style={{ marginTop: "0.8rem" }}>
        {groups.length === 0 && <span className="muted">No groups yet.</span>}
        {groups.map((g) => {
          const memberNames =
            g.members && g.members.length
              ? g.members
                  .map((m) => (typeof m === "string" ? m : m.name))
                  .join(", ")
              : "No members";

          return (
            <div key={g._id} className="list-item">
              <div className="stack-v">
                <span>{g.name}</span>
                <span className="muted">Members: {memberNames}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
