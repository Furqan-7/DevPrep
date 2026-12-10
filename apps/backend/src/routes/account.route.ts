import { Router } from "express";
import { MiddleWhere } from "../Middlewhere";
import { changePassword, deleteAccount, getAccount, updateAccount } from "../controllers/account.controller";
import { authLimit } from "../lib/rate-limit";

const router: Router = Router();

router.use(MiddleWhere);
router.get("/", getAccount);
router.patch("/", updateAccount);
// both check the password, so they share the sign-in limit
router.post("/password", authLimit, changePassword);
router.delete("/", authLimit, deleteAccount);

export default router;
