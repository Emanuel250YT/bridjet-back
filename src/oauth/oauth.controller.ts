import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { GoogleAuthGuard, GithubAuthGuard } from './oauth.guards';
import { OAuthService } from './oauth.service';
import { AuthProvider } from '../entities/user.entity';

@Controller('oauth')
export class OAuthController {
  constructor(
    private oauthService: OAuthService,
    private config: ConfigService,
  ) {}

  // Google OAuth
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  async googleAuth() {
    // Guard redirects to Google
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const user = req.user as any;
    
    const result = await this.oauthService.handleOAuthLogin(
      AuthProvider.GOOGLE,
      user.providerId,
      user.email,
      user.name,
      user.avatar,
    );

    // Redirect to frontend with token and private key
    const frontendUrl = this.config.get<string>('FRONTEND_URL');
    const redirectUrl = `${frontendUrl}/auth/callback?token=${result.accessToken}&pk=${encodeURIComponent(result.privateKey)}`;
    
    res.redirect(redirectUrl);
  }

  // GitHub OAuth
  @Get('github')
  @UseGuards(GithubAuthGuard)
  async githubAuth() {
    // Guard redirects to GitHub
  }

  @Get('github/callback')
  @UseGuards(GithubAuthGuard)
  async githubCallback(@Req() req: Request, @Res() res: Response) {
    const user = req.user as any;
    
    const result = await this.oauthService.handleOAuthLogin(
      AuthProvider.GITHUB,
      user.providerId,
      user.email,
      user.name,
      user.avatar,
    );

    // Redirect to frontend with token and private key
    const frontendUrl = this.config.get<string>('FRONTEND_URL');
    const redirectUrl = `${frontendUrl}/auth/callback?token=${result.accessToken}&pk=${encodeURIComponent(result.privateKey)}`;
    
    res.redirect(redirectUrl);
  }
}
