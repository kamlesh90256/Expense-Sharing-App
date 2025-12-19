import { Router } from "express";
import {
  createExpense,
  listGroupExpenses,
} from "../controllers/expenseController.js";

const router = Router();

router.post("/", createExpense);
router.get("/group/:groupId", listGroupExpenses);

export default router;
