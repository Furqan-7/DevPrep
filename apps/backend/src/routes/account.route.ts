import { Router } from "express";
import { MiddleWhere } from "../Middlewhere";
import { changePassword, deleteAccount, getAccount, updateAccount } from "../controllers/account.controller";
import { requestEmailChange, resendConfirmation } from "../controllers/email.controller";
import { connectGoogle, disconnectGoogle } from "../controllers/google.controller";
import { getProfile } from "../controllers/profile.controller";
import {
    contactSupport,
    deleteInterviewHistory,
    disableSharedLinks,
    downloadData,
    getSettings,
    getUsage,
    listSharedLinks,
    signOutEverywhere,
    updateSettings,
} from "../controllers/settings.controller";
import { accountEmailLimit, authLimit, exportLimit, supportLimit } from "../lib/rate-limit";

const router: Router = Router();

router.use(MiddleWhere);
router.get("/", getAccount);
router.patch("/", updateAccount);
router.get("/profile", getProfile);
router.get("/settings", getSettings);
router.patch("/settings", updateSettings);
router.get("/usage", getUsage);
router.get("/export", exportLimit, downloadData);
router.delete("/interviews", deleteInterviewHistory);
router.get("/shared-links", listSharedLinks);
router.delete("/shared-links", disableSharedLinks);
router.post("/sign-out-everywhere", signOutEverywhere);
router.post("/support", supportLimit, contactSupport);
router.post("/google", connectGoogle);
router.delete("/google", disconnectGoogle);
router.post("/email/verify", accountEmailLimit, resendConfirmation);
// these check the password, so they share the sign-in limit
router.post("/email", authLimit, accountEmailLimit, requestEmailChange);
router.post("/password", authLimit, changePassword);
router.delete("/", authLimit, deleteAccount);

export default router;
