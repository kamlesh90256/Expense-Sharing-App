import { useEffect, useState } from "react";
import { userApi, groupApi, expenseApi } from "./services/api";
import UserPanel from "./components/UserPanel";
import GroupPanel from "./components/GroupPanel";
import ExpensePanelClean from "./components/ExpensePanelClean";
import BalancePanel from "./components/BalancePanel";

const TABS = ["Users", "Groups", "Expenses", "Balances"];

export default function App() {
  const [activeTab, setActiveTab] = useState("Users");
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState("");

  const refreshUsers = async () => {
    const data = await userApi.list();
    setUsers(data);
  };

  const refreshGroups = async () => {
    const data = await groupApi.list();
    setGroups(data);
  };

  useEffect(() => {
    refreshUsers();
    refreshGroups();
  }, []);

  useEffect(() => {
    if (!selectedGroupId && groups.length > 0) {
      setSelectedGroupId(groups[0]._id);
    }
  }, [groups, selectedGroupId]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="stack-v">
          <div className="app-title">Cred Resolve</div>
          <span className="muted">
            Minimal Splitwise-style expense sharing demo
          </span>
        </div>
        <div className="app-tabs">
          {TABS.map((tab) => (
            <button
              key={tab}
              className={`app-tab ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      <main className="card-grid">
        {activeTab === "Users" && (
          <UserPanel users={users} onCreated={refreshUsers} />
        )}

        {activeTab === "Groups" && (
          <GroupPanel
            users={users}
            groups={groups}
            onCreated={async () => {
              await refreshGroups();
            }}
          />
        )}

        {activeTab === "Expenses" && (
          <ExpensePanelClean
            users={users}
            groups={groups}
            selectedGroupId={selectedGroupId}
            onGroupChange={setSelectedGroupId}
            onExpenseCreated={async () => {
              await refreshGroups();
            }}
          />
        )}

        {activeTab === "Balances" && (
          <BalancePanel
            users={users}
            groups={groups}
            selectedGroupId={selectedGroupId}
            onGroupChange={setSelectedGroupId}
          />
        )}
      </main>
    </div>
  );
}
