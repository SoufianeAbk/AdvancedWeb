import { Router } from "express";
import { getProfile, login, register } from "../../business/auth.service";
import { authenticate, currentUser } from "../middleware/auth";
import { authLimiter } from "../middleware/rate-limits";
import { validateBody } from "../middleware/validation";
import { loginSchema, registerSchema } from "../schemas";

export const authRouter = Router();

authRouter.post("/register", authLimiter, validateBody(registerSchema), async (req, res) => {
  res.status(201).json(await register(req.body));
});

authRouter.post("/login", authLimiter, validateBody(loginSchema), async (req, res) => {
  res.json(await login(req.body.email, req.body.password));
});

authRouter.get("/me", authenticate, async (req, res) => {
  res.json(await getProfile(currentUser(req).id));
});
