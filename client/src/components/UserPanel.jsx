import { useState } from "react";
import { userApi } from "../services/api";

export default function UserPanel({ users, onCreated }) {
  const [form, setForm] = useState({ name: "", email: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email) return;
    setLoading(true);
    try {
      await userApi.create(form);
      setForm({ name: "", email: "" });
      await onCreated();
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card">
      <h2 className="card-title">Users</h2>
      <p className="muted" style={{ marginBottom: "0.6rem" }}>
        Step 1 – Add the people who will share expenses. You can then use them
        while creating groups.
      </p>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label className="form-label">Name</label>
          <input
            className="form-input"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Alice"
          />
        </div>
        <div className="form-field">
          <label className="form-label">Email</label>
          <input
            className="form-input"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="alice@example.com"
          />
        </div>
        <button className="button" type="submit" disabled={loading}>
          {loading ? "Creating..." : "Add User"}
        </button>
      </form>

      <div className="list" style={{ marginTop: "0.8rem" }}>
        {users.length === 0 && <span className="muted">No users yet.</span>}
        {users.length > 0 && (
          <span className="muted">Total users: {users.length}</span>
        )}
        {users.map((u) => (
          <div key={u._id} className="list-item row-between">
            <span>{u.name}</span>
            <span className="muted" style={{ fontSize: "0.75rem" }}>
              {u.email}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
