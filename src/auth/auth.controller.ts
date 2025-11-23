import { Controller, Post, Get, Body, Query, HttpException, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() body: { email: string }) {
    const { email } = body;
    if (!email) {
      throw new HttpException('Email required', HttpStatus.BAD_REQUEST);
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new HttpException('Invalid email format', HttpStatus.BAD_REQUEST);
    }

    await this.authService.createRegistration(email);
    return { ok: true, message: 'Check your email for activation link' };
  }

  @Get('activate')
  async activate(
    @Query('token') token: string,
    @Query('p') passphraseEncrypted?: string,
  ) {
    if (!token || !passphraseEncrypted) {
      throw new HttpException('Invalid activation link', HttpStatus.BAD_REQUEST);
    }

    const result = await this.authService.activate(token, passphraseEncrypted);
    
    if (!result) {
      throw new HttpException('Invalid or expired token', HttpStatus.BAD_REQUEST);
    }

    return result;
  }

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    const { email, password } = body;
    
    if (!email || !password) {
      throw new HttpException('Email and password required', HttpStatus.BAD_REQUEST);
    }

    const result = await this.authService.login(email, password);
    
    if (!result) {
      throw new HttpException('Invalid credentials', HttpStatus.UNAUTHORIZED);
    }

    return result;
  }

  @Post('set-password')
  async setPassword(
    @Body() body: { email: string; password: string; privateKey: string },
  ) {
    const { email, password, privateKey } = body;
    
    if (!email || !password || !privateKey) {
      throw new HttpException('Email, password and privateKey required', HttpStatus.BAD_REQUEST);
    }

    await this.authService.setPassword(email, password, privateKey);
    
    return { ok: true, message: 'Password set successfully' };
  }
}
