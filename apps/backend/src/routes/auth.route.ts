import { Router } from "express";
import { signup, signin, google, googleCallback, me, forgotPassword, resetPassword } from "../controllers/auth.controller";
import { authLimit, resetEmailLimit } from "../lib/rate-limit";


const router: Router = Router();

router.post('/signup', authLimit, signup);
router.post('/signin', authLimit, signin);
router.post('/forgot-password', resetEmailLimit, forgotPassword);
router.post('/reset-password', authLimit, resetPassword);
router.get('/google', google);
router.get('/google/callback', googleCallback);
// Used by the frontend's useCurrentUser hook to identify Google OAuth users
// (whose JWT lives in an httpOnly cookie, invisible to client-side JS).
router.get('/me', me);

export default router;
