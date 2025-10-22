import { Request, Response, NextFunction } from 'express';
import { UserService } from '@services/user.service';
import { ResponseHelper } from '@utils/response.helper';
import { AppError } from '@middlewares/error.middleware';
import { HTTP_STATUS, ERROR_CODES } from '@utils/constants';

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  createUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.userService.createUser(req.body);
      return ResponseHelper.success(
        res,
        user,
        'User created successfully',
        HTTP_STATUS.CREATED
      );
    } catch (error) {
      next(error);
    }
  };

  getUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;

      const result = await this.userService.getUsers(page, limit, search);

      return ResponseHelper.paginated(
        res,
        result.users,
        page,
        limit,
        result.total
      );
    } catch (error) {
      next(error);
    }
  };

  getUserById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.userService.getUserById(req.params.id);

      if (!user) {
        throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.USER_NOT_FOUND);
      }

      return ResponseHelper.success(res, user);
    } catch (error) {
      next(error);
    }
  };

  updateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.userService.updateUser(req.params.id, req.body);
      return ResponseHelper.success(res, user, 'User updated successfully');
    } catch (error) {
      next(error);
    }
  };

  deleteUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.userService.deleteUser(req.params.id);
      return ResponseHelper.success(res, null, 'User deleted successfully');
    } catch (error) {
      next(error);
    }
  };
}