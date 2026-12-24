import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../common/types/request-context.js';
import type { SessionUser } from './auth.repository.js';
import { AuthService, type Session } from './auth.service.js';
import { ActivateAccountDto } from './dto/activate-account.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { CheckLinkDto } from './dto/check-link.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PasswordRecoveryDto } from './dto/password-recovery.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileService } from './profile.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(ProfileService) private readonly profileService: ProfileService,
  ) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() body: LoginDto): Promise<Session> {
    return this.authService.login(body.email, body.password);
  }

  @Post('password-recovery')
  @HttpCode(200)
  requestPasswordRecovery(
    @Body() body: PasswordRecoveryDto,
  ): Promise<{ message: string }> {
    return this.authService.requestPasswordRecovery(body.email);
  }

  @Post('links/check')
  @HttpCode(200)
  checkLink(@Body() body: CheckLinkDto): Promise<{ valid: boolean }> {
    return this.authService.checkLink(body.token, body.type);
  }

  @Post('password-reset')
  @HttpCode(204)
  resetPassword(@Body() body: ResetPasswordDto): Promise<void> {
    return this.authService.resetPassword(body.token, body.password);
  }

  @Post('account-activation')
  @HttpCode(204)
  activateAccount(@Body() body: ActivateAccountDto): Promise<void> {
    return this.authService.activateAccount(body.token, body.password);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser): Promise<SessionUser> {
    return this.profileService.getProfile(user.userId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateProfileDto,
  ): Promise<SessionUser> {
    return this.profileService.updateProfile(user.userId, body);
  }

  @Put('me/password')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ChangePasswordDto,
  ): Promise<void> {
    return this.profileService.changePassword(
      user.userId,
      body.currentPassword,
      body.newPassword,
    );
  }
}
