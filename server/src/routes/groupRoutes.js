import { Router } from "express";
import {
  createGroup,
  listGroups,
  getGroupBalances,
  recordSettlement,
} from "../controllers/groupController.js";

const router = Router();

router.post("/", createGroup);
router.get("/", listGroups);
router.get("/:groupId/balances", getGroupBalances);
router.post("/:groupId/settlements", recordSettlement);

export default router;
