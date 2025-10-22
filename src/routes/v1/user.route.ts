import express from 'express';
import { UserController } from '@controllers/user.controller';
import { authMiddleware } from '@middlewares/auth.middleware';
import { validate } from '@middlewares/validate.middleware';
import {
  createUserSchema,
  updateUserSchema,
  getUserSchema,
  getUsersSchema,
} from '@validations/user.validation';

const router = express.Router();
const userController = new UserController();

router.post('/', validate(createUserSchema), userController.createUser);

router.get('/', validate(getUsersSchema), userController.getUsers);

router.get('/:id', validate(getUserSchema), userController.getUserById);

router.put(
  '/:id',
  authMiddleware,
  validate(updateUserSchema),
  userController.updateUser
);

router.delete('/:id', authMiddleware, validate(getUserSchema), userController.deleteUser);

export default router;