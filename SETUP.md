# Quick Start Guide

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 13+ installed and running
- SMTP server access (Gmail, SendGrid, etc.)

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file:
```bash
cp .env.example .env
```

Generate a secure SERVER_AES_KEY:
```bash
node scripts/generate-key.js
```

Edit `.env` with your configuration:
```env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=your_password
DATABASE_NAME=bridjet

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Server AES Key (generated from script)
SERVER_AES_KEY=your_generated_key_here

# Email (example with Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=noreply@bridjet.com

# Frontend
FRONTEND_URL=http://localhost:3000

# OAuth - Google (get from Google Cloud Console)
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALLBACK_URL=http://localhost:4000/api/oauth/google/callback

# OAuth - GitHub (get from GitHub Developer Settings)
GITHUB_CLIENT_ID=your-client-id
GITHUB_CLIENT_SECRET=your-client-secret
GITHUB_CALLBACK_URL=http://localhost:4000/api/oauth/github/callback

# Blockchain (Mumbai Testnet example)
CHAIN_ID=80001
RPC_URL=https://rpc-mumbai.maticvigil.com
BUNDLER_URL=https://api.stackup.sh/v1/node/YOUR_API_KEY
PAYMASTER_URL=https://api.stackup.sh/v1/paymaster/YOUR_API_KEY
ENTRY_POINT_ADDRESS=0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789
SIMPLE_ACCOUNT_FACTORY=0x9406Cc6185a346906296840746125a0E44976454

# API
PORT=4000
API_PREFIX=api
```

### 3. Setup Database

Create the database:
```bash
# Using psql
createdb bridjet

# Or connect to PostgreSQL and run:
CREATE DATABASE bridjet;
```

The application will auto-sync tables on first run (development mode).

### 4. Configure OAuth Providers (Optional)

#### Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URI: `http://localhost:4000/api/oauth/google/callback`
6. Copy Client ID and Secret to `.env`

#### GitHub OAuth

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Create a new OAuth App
3. Set callback URL: `http://localhost:4000/api/oauth/github/callback`
4. Copy Client ID and Secret to `.env`

### 5. Configure Blockchain (Optional)

For ERC-4337 functionality, you need:

1. **RPC Provider**: Alchemy, Infura, or public RPC
2. **Bundler**: Stackup, Pimlico, or run your own
3. **Paymaster** (optional): For gasless transactions

Example with Stackup (Mumbai):
1. Sign up at [Stackup](https://www.stackup.sh/)
2. Create an API key
3. Update `.env` with your Stackup URLs

### 6. Configure Email

#### Gmail Example

1. Enable 2FA on your Google account
2. Generate an App Password: [Google App Passwords](https://myaccount.google.com/apppasswords)
3. Use the app password in `.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
```

#### SendGrid Example

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-api-key
```

### 7. Run the Application

Development mode (with auto-reload):
```bash
npm run start:dev
```

Production build:
```bash
npm run build
npm run start:prod
```

The server will start on `http://localhost:4000`

### 8. Test the API

You can use the included HTML demo:
1. Open `examples/client-demo.html` in a browser
2. Or use curl/Postman to test endpoints

#### Test Registration

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'
```

Check your email for the activation link!

## Troubleshooting

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution**: Make sure PostgreSQL is running:
```bash
# Check status
pg_ctl status

# Start PostgreSQL
pg_ctl start
```

### Email Not Sending

**Solution**: 
1. Check SMTP credentials in `.env`
2. For Gmail, ensure you're using an App Password, not your regular password
3. Check firewall/network restrictions

### OAuth Redirect Error

```
redirect_uri_mismatch
```

**Solution**: Make sure the callback URL in your OAuth provider settings exactly matches the one in `.env`

### TypeScript Errors

```bash
# Clean build and reinstall
rm -rf node_modules dist
npm install
npm run build
```

## Next Steps

1. Read [API_DOCS.md](./API_DOCS.md) for detailed API documentation
2. Test all authentication flows
3. Integrate with your frontend application
4. Set up proper monitoring and logging
5. Configure rate limiting for production
6. Set up CI/CD pipeline

## Production Checklist

- [ ] Set `synchronize: false` in TypeORM config
- [ ] Create proper database migrations
- [ ] Use KMS for SERVER_AES_KEY
- [ ] Enable HTTPS
- [ ] Configure rate limiting
- [ ] Set up monitoring (Sentry, DataDog, etc.)
- [ ] Configure database backups
- [ ] Set proper CORS origins
- [ ] Use environment-specific configs
- [ ] Set up logging (Winston, Pino)
- [ ] Configure health checks
- [ ] Set up load balancing
- [ ] Review security best practices

## Support

For issues or questions:
1. Check the [API_DOCS.md](./API_DOCS.md)
2. Review error logs in console
3. Test with curl/Postman first
4. Check PostgreSQL logs for database issues
