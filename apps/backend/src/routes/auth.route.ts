import { Router } from "express";
import { signup, signin, forgotPassword, resetPassword } from "../controllers/auth.controller";
import { confirmEmail } from "../controllers/email.controller";
import { google, googleCallback, providers } from "../controllers/google.controller";
import { authLimit, resetEmailLimit } from "../lib/rate-limit";

const router: Router = Router();

router.post('/signup', authLimit, signup);
router.post('/signin', authLimit, signin);
router.post('/forgot-password', resetEmailLimit, forgotPassword);
router.post('/reset-password', authLimit, resetPassword);
router.post('/confirm-email', authLimit, confirmEmail);
router.get('/providers', providers);
router.get('/google', google);
router.get('/google/callback', googleCallback);

export default router;
