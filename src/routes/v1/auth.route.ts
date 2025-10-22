import express from 'express';
import { AuthController } from '@controllers/auth.controller';
import { authMiddleware } from '@middlewares/auth.middleware';
import { validate } from '@middlewares/validate.middleware';
import { registerSchema, loginSchema } from '@validations/auth.validation';

const router = express.Router();
const authController = new AuthController();

router.post('/register', validate(registerSchema), authController.register);

router.post('/login', validate(loginSchema), authController.login);

router.post('/logout', authMiddleware, authController.logout);

export default router;