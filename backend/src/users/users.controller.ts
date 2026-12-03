import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { successResult, type Result } from '../common/result.js';
import { Audit } from '../audit/audit.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CreateUserDto } from './create-user.dto.js';
import { QueryUserDto } from './query-user.dto.js';
import { ResetUserPasswordDto } from './reset-user-password.dto.js';
import { UpdateUserDto } from './update-user.dto.js';
import {
  UsersService,
  type SafeUser,
  type UserPage,
} from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get()
  async findAll(@Query() query: QueryUserDto): Promise<Result<UserPage>> {
    return successResult(await this.usersService.findPage(query));
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Post()
  @Audit('CREATE', 'user')
  async create(@Body() input: CreateUserDto): Promise<Result<SafeUser>> {
    return successResult(await this.usersService.create(input));
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch(':id')
  @Audit('UPDATE', 'user')
  async update(
    @Param('id') id: string,
    @Body() input: UpdateUserDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Result<SafeUser>> {
    return successResult(await this.usersService.update(id, input, user));
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch(':id/password')
  @Audit('RESET_PASSWORD', 'user')
  async resetPassword(
    @Param('id') id: string,
    @Body() input: ResetUserPasswordDto,
  ): Promise<Result<SafeUser>> {
    return successResult(
      await this.usersService.resetPassword(id, input.password),
      '密码重置成功',
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  @Audit('DELETE', 'user')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<Result<{ id: string }>> {
    return successResult(await this.usersService.remove(id, user), '用户删除成功');
  }
}
