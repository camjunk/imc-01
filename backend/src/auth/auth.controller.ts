import { Body, Controller, Post } from '@nestjs/common';
import { successResult, type Result } from '../common/result.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './login.dto.js';
import { Public } from './public.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  async login(
    @Body() input: LoginDto,
  ): Promise<Result<{ accessToken: string; role: 'ADMIN' | 'USER' }>> {
    return successResult(await this.authService.login(input));
  }
}
