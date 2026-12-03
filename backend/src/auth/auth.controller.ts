import { Body, Controller, Patch, Post, UseGuards } from '@nestjs/common';
import { Audit } from '../audit/audit.decorator.js';
import { successResult, type Result } from '../common/result.js';
import type { AuthUser } from './auth.types.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto } from './change-password.dto.js';
import { CurrentUser } from './current-user.decorator.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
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

  @UseGuards(JwtAuthGuard)
  @Patch('change-password')
  @Audit('CHANGE_PASSWORD', 'user')
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() input: ChangePasswordDto,
  ): Promise<Result<{ id: string }>> {
    return successResult(await this.authService.changePassword(user.id, input));
  }
}
