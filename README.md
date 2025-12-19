# Cred Resolve – Expense Sharing (MERN)

A minimal Splitwise-style **expense sharing application** built using the **MERN stack**.

It demonstrates:

- Creating **users** and **groups**
- Adding **shared expenses** with three split types:
  - **Equal** – divide equally among all group members
  - **Exact** – explicit amount per member (must sum to total)
  - **Percentage** – percentage per member (must sum to 100)
- Tracking **who owes whom**
- Computing **simplified settlements** for each group
- Recording **settlement payments** as expenses

This is designed as an **engineering assignment** to showcase backend design, balance logic, and a simple but clear UI.

---

## 1. Tech Stack & Project Structure

**Stack**

- **Backend**: Node.js, Express, MongoDB (Mongoose)
- **Frontend**: React + Vite
- **Language**: JavaScript (ES modules where supported)

**Folder layout**

```text
cred resolve/
  ├─ server/          # Express + Mongoose backend
  │  ├─ src/
  │  │  ├─ models/    # User, Group, Expense
  │  │  ├─ services/  # expenseService, balanceService
  │  │  ├─ routes/    # /users, /groups, /expenses
  │  │  └─ app.js
  │  ├─ .env.example
  │  └─ package.json
  ├─ client/          # React + Vite frontend
  │  ├─ src/
  │  │  ├─ components/  # UsersPanel, GroupsPanel, ExpensePanel, BalancePanel
  │  │  ├─ api/         # axios client for /api
  │  │  └─ main.jsx
  │  └─ package.json
  ├─ README.md
  └─ .gitignore
```

---

## 2. Features

### Core user flows

1. **Create users**

   - Add people who will participate in group expenses.

2. **Create groups**

   - Choose a **group name** (e.g. “Goa Trip”).
   - Select one or more **existing users** as members.
   - Groups display **member names**, not just counts.

3. **Add expenses**

   - Choose a **group** and a **payer** (restricted to that group’s members).
   - Enter description and total amount.
   - Choose a split type:
     - **EQUAL**
       - Amount is split equally among all group members.
     - **EXACT**
       - Enter a specific amount per member.
       - The client **validates** that the sum of amounts equals the total.
     - **PERCENT**
       - Enter a percentage per member.
       - The client **validates** that percentages sum to 100.
   - Expense history per group is visible under “Recent expenses”.

4. **View balances & settlements**

   - For a selected group, compute:
     - **Net balance per user** (positive = others owe them, negative = they owe others).
     - A **simplified list of settlement transactions** (e.g. “Alice pays Bob ₹500”).

5. **Record settlements**
   - For any suggested settlement (“X pays Y ₹amount”), you can click **Settle**.
   - This creates a **settlement expense** in the backend, so future balances include this payment.

---

## 3. Running the Application

### 3.1 Prerequisites

- Node.js (LTS)
- MongoDB running locally or a MongoDB URI

### 3.2 Backend

From the root:

```bash
cd server
npm install

# copy environment file if needed
cp .env.example .env   # on Windows: copy .env.example .env

# update .env if you are not using the default MongoDB URI
npm run dev
```

Defaults (see `.env.example`):

- `MONGODB_URI=mongodb://localhost:27017/cred_resolve`
- `PORT=5000`

Backend will run at: `http://localhost:5000`

#### Key API endpoints (`/api`)

- `POST /api/users` – create user
- `GET  /api/users` – list users
- `POST /api/groups` – create group
- `GET  /api/groups` – list groups
- `GET  /api/groups/:groupId/balances` – net + simplified balances
- `POST /api/groups/:groupId/settlements` – record a settlement payment as an expense
- `POST /api/expenses` – create expense (EQUAL / EXACT / PERCENT)
- `GET  /api/expenses/group/:groupId` – list expenses for a group

### 3.3 Frontend

In a separate terminal:

```bash
cd client
npm install
npm run dev
```

Vite dev server runs at (by default):

- `http://localhost:5173`

The Vite dev server is configured to **proxy `/api` to `http://localhost:5000`**, so the frontend talks to the backend without CORS or manual URL changes.

---

## 4. How to Use (Demo Script)

This is useful when presenting to a recruiter.

1. **Step 1 – Users**

   - Go to the **Users** tab.
   - Add a few users (e.g. _Aditya Gupta_, _Ashish Ranjan_, _Rohit_).
   - Show that the total user count updates.

2. **Step 2 – Groups**

   - Go to **Groups**.
   - Create a group (e.g. “Goa Trip”) and add some of those users.
   - Point out that:
     - Group cards show `Members: name1, name2, ...`.
     - Only users from this list will be valid in expenses for this group.

3. **Step 3 – Expenses**

   - Go to **Expenses**.
   - Select the “Goa Trip” group.
   - Pick a payer from the dropdown (note: **only group members** appear).
   - Add a few expenses:
     - **EQUAL** example:
       - Amount: 1500, 3 members → each owes 500.
     - **EXACT** example:
       - Amount: 1000, 2 members → 600 + 400 (form enforces 600 + 400 = 1000).
     - **PERCENT** example:
       - Amount: 2000, 2 members → 60% + 40% (form enforces sum = 100).
   - Show the **Recent expenses** list updating.

4. **Step 4 – Balances & Settlements**
   - Go to **Balances**.
   - Select the same group and click **Recompute balances**.
   - Explain:
     - Net balance per user (who owes vs who is owed).
     - Simplified settlement suggestions (“X pays Y ₹amount”).
   - Click **Settle** on one suggestion:
     - A **settlement expense** is created in the backend.
     - Balances recompute and update immediately.

---

## 5. Important Design & Edge Cases

### 5.1 Data model

- **User**
  - `{ name, email }`
- **Group**
  - `{ name, members: [ObjectId<User>] }`
- **Expense**
  - `{ description, amount, paidBy, group, splitType, splits[] }`
  - `splitType ∈ { EQUAL, EXACT, PERCENT }`
  - `splits[]` holds the final per-user shares after applying the split rule.

### 5.2 Split logic (`expenseService`)

- **Equal**

  - Each member’s share = `amount / memberCount`.
  - Uses rounding with a small epsilon to avoid floating-point errors.

- **Exact**

  - Client and server both validate that:
    - `Σ(split.amount) === totalAmount`
  - If invalid, a clear error message is returned to the UI.

- **Percent**
  - Client and server both validate that:
    - `Σ(split.percent) === 100`
  - Each share = `(percent / 100) * amount`.

### 5.3 Balance calculation & simplification (`balanceService`)

1. For each expense:
   - Payer gets `+amount`.
   - Each participant gets `-share`.
2. Aggregate into per-user **net balances**.
3. Build:
   - `debtors` = users with net < 0
   - `creditors` = users with net > 0
4. Use a **greedy algorithm**:
   - Pair largest debtor with largest creditor until all nets are ~0.
   - Output is a minimal list of settlement transactions.

### 5.4 Edge cases handled

- **Cross-group expenses**

  - Payer must be a **member of the selected group** (frontend + backend validation).
  - All split users (Exact / Percent) must belong to the group.
  - Prevents the “third person not in Goa group paying for Goa” scenario.

- **Invalid splits**

  - Exact amounts not matching total → error, expense not created.
  - Percentages not summing to 100 → error, expense not created.

- **UI clarity**
  - Step-by-step guidance (“Step 1 – Add users”, “Step 2 – Create group”, etc.).
  - Helpful messages when no group / expenses / balances are available.

---

## 6. Possible Extensions

If you want to extend this project:

- User authentication and per-user sessions
- Invite links / join codes for groups
- Export balances and expenses to CSV
- Notifications or email summaries
- Additional split types (e.g. weighted shares)

---

## 7. Conclusion

**Cred Resolve** demonstrates an end‑to‑end, well‑structured MERN application:

- Clear separation between models, services, and controllers.
- Robust split and balance logic with validation.
- Beginner-friendly UI that walks users through the whole flow.
- Proper handling of common edge cases in expense sharing systems.

Use this repository to showcase your system design thinking and full‑stack skills to recruiters.
