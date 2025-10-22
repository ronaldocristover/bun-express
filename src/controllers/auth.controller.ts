import { Request, Response, NextFunction } from 'express';
import { AuthService } from '@services/auth.service';
import { ResponseHelper } from '@utils/response.helper';
import { HTTP_STATUS } from '@utils/constants';

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await this.authService.register(req.body);
      return ResponseHelper.success(
        res,
        result,
        'User registered successfully',
        HTTP_STATUS.CREATED
      );
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;
      const result = await this.authService.login(email, password);
      return ResponseHelper.success(res, result, 'Login successful');
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // For JWT-based auth, logout is typically client-side (token deletion)
      // Here we can implement token blacklisting if needed
      return ResponseHelper.success(res, null, 'Logout successful');
    } catch (error) {
      next(error);
    }
  };
}