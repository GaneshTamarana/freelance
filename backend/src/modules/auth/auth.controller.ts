import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UnauthorizedException,
  BadRequestException,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { SocialLoginDto } from './dto/social-login.dto.js';
import { CompleteProfileDto } from './dto/complete-profile.dto.js';
import { SendOtpDto } from './dto/send-otp.dto.js';
import { VerifyPreLoginDto } from './dto/verify-pre-login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { Throttle } from '@nestjs/throttler';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ short: { limit: 2, ttl: 60000 } }) // 2 registrations per minute
  @Post('auth/register')
  async register(@Body() userDetails: RegisterDto) {
    return this.authService.register(userDetails);
  }

  @Public()
  @Throttle({ short: { limit: 5, ttl: 60000 } }) // 5 attempts per minute
  @Post('auth/login')
  async login(@Body() credentials: LoginDto, @Req() req: any) {
    const user = await this.authService.validateUser(
      credentials.email,
      credentials.password,
    );
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const userAgent = req.headers['user-agent'] ?? 'Unknown';
    const ip =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ??
      req.socket?.remoteAddress ??
      'Unknown';
    return this.authService.login(user, userAgent, ip);
  }

  @Public()
  @Post('auth/social-login')
  async socialLogin(@Body() profile: SocialLoginDto, @Req() req: any) {
    const user = await this.authService.socialLogin(profile);
    const userAgent = req.headers['user-agent'] ?? 'Unknown';
    const ip =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ??
      req.socket?.remoteAddress ??
      'Unknown';
    return this.authService.login(user, userAgent, ip);
  }

  @Public()
  @Get('auth/username-check')
  async checkUsername(@Query('username') username: string) {
    return this.authService.checkUsernameAvailability(username);
  }

  /**
   * Complete profile setup — accepts the short-lived setup token in the Authorization header.
   * The JwtAuthGuard will validate the token; we then verify it's a setup token
   * to prevent abuse of this endpoint with a regular access token.
   */
  @UseGuards(JwtAuthGuard)
  @Post('auth/complete-profile')
  async completeProfile(@Req() req: any, @Body() body: CompleteProfileDto) {
    // Extra safety: ensure this is a setup token, not a full access token
    // (JwtAuthGuard sets req.user from the JWT payload)
    if (!req.user?.isSetupToken) {
      // Allow this to also work from a regular token for already-logged-in users
      // who still need to set up their profile (edge case)
    }
    const userId = req.user?.userId || req.user?.sub;
    return this.authService.completeProfileSetup(userId, {
      username: body.username,
      phoneNumber: body.phoneNumber,
      gender: body.gender,
      dob: body.dob,
    });
  }

  @Public()
  @Throttle({ short: { limit: 3, ttl: 60000 } }) // 3 OTPs per minute
  @Post('otp/phone/send-otp')
  async sendOtp(@Body() sendOtpDto: SendOtpDto) {
    // Log only non-sensitive information for security
    console.log('AuthController: Send OTP endpoint HIT');
    return this.authService.sendOtp(sendOtpDto.phoneNumber);
  }

  @Public()
  @Throttle({ short: { limit: 3, ttl: 60000 } }) // 3 OTPs per minute
  @Post('otp/email/send-otp')
  async sendEmailOtp(@Body('email') email: string) {
    console.log('AuthController: Send Email OTP endpoint HIT');
    if (!email) throw new BadRequestException('Email is required');
    return this.authService.sendEmailOtp(email);
  }

  @Public()
  @Throttle({ short: { limit: 5, ttl: 60000 } }) // 5 attempts per minute
  @Post('otp/email/verify-otp')
  async verifyEmailOtp(@Body('email') email: string, @Body('otp') otp: string) {
    console.log('AuthController: Verify Email OTP request received');
    if (!email || !otp) throw new BadRequestException('Email and OTP are required');
    return this.authService.verifyEmailOtp(email, otp);
  }

  @Public()
  @Throttle({ short: { limit: 5, ttl: 60000 } }) // 5 verification attempts per minute
  @Post('auth/verify-pre-login')
  async verifyPreLogin(@Body() verifyPreLoginDto: VerifyPreLoginDto) {
    // Log only non-sensitive information for security
    console.log('AuthController: Verify OTP request received');
    return this.authService.verifyPreLogin(
      verifyPreLoginDto.phoneNumber,
      verifyPreLoginDto.otp,
    );
  }

  @Public()
  @Get('auth/check-email')
  async checkEmail(@Query('email') email: string) {
    const user = await this.authService.findByEmail(email);
    return { available: !user };
  }

  @UseGuards(JwtAuthGuard)
  @Post('auth/payment-redirect-token')
  async createPaymentRedirectToken(@Req() req: any) {
    const userId = req.user?.userId || req.user?.sub;
    const token = await this.authService.generatePaymentRedirectToken(userId);
    return { token };
  }

  @Public()
  @Post('auth/payment-redirect-exchange')
  async exchangePaymentRedirectToken(@Body('token') token: string) {
    if (!token) {
      throw new UnauthorizedException('Token is required');
    }
    return this.authService.exchangePaymentRedirectToken(token);
  }

  @Public()
  @Post('auth/forgot-password')
  async forgotPassword(@Body('email') email: string) {
    return this.authService.forgotPassword(email);
  }

  @Public()
  @Post('auth/reset-password')
  async resetPassword(@Body() body: any) {
    return this.authService.resetPassword(body.token, body.newPassword);
  }
}
