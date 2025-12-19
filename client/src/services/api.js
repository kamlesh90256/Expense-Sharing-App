import axios from "axios";

const api = axios.create({
  baseURL: "/api",
});

export const userApi = {
  async list() {
    const { data } = await api.get("/users");
    return data;
  },
  async create(payload) {
    const { data } = await api.post("/users", payload);
    return data;
  },
};

export const groupApi = {
  async list() {
    const { data } = await api.get("/groups");
    return data;
  },
  async create(payload) {
    const { data } = await api.post("/groups", payload);
    return data;
  },
  async balances(groupId) {
    const { data } = await api.get(`/groups/${groupId}/balances`);
    return data;
  },
  async settle(groupId, payload) {
    const { data } = await api.post(`/groups/${groupId}/settlements`, payload);
    return data;
  },
};

export const expenseApi = {
  async create(payload) {
    const { data } = await api.post("/expenses", payload);
    return data;
  },
  async listByGroup(groupId) {
    const { data } = await api.get(`/expenses/group/${groupId}`);
    return data;
  },
};

export default api;
