# 🚀 Bridjet Backend - ERC-4337 Account Abstraction

Production-ready backend API for ERC-4337 Smart Account abstraction with multiple authentication methods. Users can create blockchain wallets using familiar Web2 authentication flows.

## ✨ Features

### Authentication
- ✅ **Email/Password Registration** with magic link activation
- ✅ **OAuth Integration** (Google, GitHub) - easily extensible
- ✅ **JWT-based Sessions** with secure token management
- ✅ **Magic Links** for passwordless activation

### Wallet Management
- ✅ **ERC-4337 Smart Accounts** - deterministic address generation
- ✅ **Private Key Encryption** - AES-256-GCM with server-side key management
- ✅ **UserOperations** - sign and submit bundled transactions
- ✅ **Paymaster Support** - gasless transaction capability
- ✅ **Multi-chain Support** - configurable for any EVM chain

### Security
- ✅ **End-to-end Encryption** - private keys never stored in plaintext
- ✅ **Secure Key Rotation** - support for SERVER_AES_KEY rotation
- ✅ **One-time Private Key Delivery** - keys returned only on activation/login
- ✅ **Expired Token Cleanup** - automatic cleanup of old registration tokens

## 🛠 Tech Stack

- **Framework**: NestJS (TypeScript)
- **Database**: PostgreSQL + TypeORM
- **Authentication**: Passport (JWT, OAuth)
- **Blockchain**: ethers.js v6, viem, permissionless.js
- **Email**: Nodemailer (SMTP)
- **Encryption**: Node.js Crypto (AES-256-GCM)

## 📦 Project Structure

```
bridjet-back/
├── src/
│   ├── auth/                 # Authentication module
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── jwt.strategy.ts
│   │   └── dto/
│   ├── oauth/                # OAuth providers module
│   │   ├── oauth.controller.ts
│   │   ├── oauth.service.ts
│   │   ├── google.strategy.ts
│   │   └── github.strategy.ts
│   ├── wallet/               # ERC-4337 wallet module
│   │   ├── wallet.controller.ts
│   │   ├── wallet.service.ts
│   │   └── wallet.module.ts
│   ├── entities/             # TypeORM entities
│   │   ├── user.entity.ts
│   │   ├── wallet.entity.ts
│   │   └── registration.entity.ts
│   ├── repositories/         # Data access layer
│   ├── services/             # Shared services
│   │   ├── crypto.service.ts
│   │   ├── mailer.service.ts
│   │   └── tasks.service.ts
│   ├── app.module.ts
│   └── main.ts
├── examples/                 # Usage examples
│   ├── client-demo.html
│   └── frontend-integration.ts
├── scripts/
│   └── generate-key.js       # SERVER_AES_KEY generator
├── .env                      # Environment configuration
├── package.json
├── README.md
├── SETUP.md                  # Detailed setup guide
└── API_DOCS.md              # API documentation
```

## 🚀 Quick Start

See [SETUP.md](./SETUP.md) for detailed installation instructions.

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
# Generate encryption key
node scripts/generate-key.js

# Copy and edit environment file
cp .env.example .env
# Edit .env with your settings
```

### 3. Setup Database
```bash
createdb bridjet
```

### 4. Start Server
```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

Server runs on `http://localhost:4000/api`

## 📚 Documentation

- **[SETUP.md](./SETUP.md)** - Complete setup guide with troubleshooting
- **[API_DOCS.md](./API_DOCS.md)** - Detailed API endpoint documentation
- **[examples/client-demo.html](./examples/client-demo.html)** - Interactive HTML demo
- **[examples/frontend-integration.ts](./examples/frontend-integration.ts)** - TypeScript integration guide

## 🔐 Security Flow

### Registration & Activation

1. **User registers** with email
2. **Server generates**:
   - Random 32-byte private key (EOA)
   - Random 32-byte passphrase
   - Encrypts private key with passphrase (AES-256-GCM)
   - Encrypts passphrase with SERVER_AES_KEY
3. **Magic link sent** to email with encrypted payload
4. **User clicks link**:
   - Server decrypts passphrase → decrypts private key
   - Returns private key **once** to client
   - User stores it securely
5. **User sets password** to enable traditional login

### Login Flow

1. **User logs in** with email/password
2. **Server validates** credentials
3. **Server decrypts** stored private key
4. **Returns**: JWT token + private key
5. **Client stores** both for session

### Key Management

```
Private Key (32 bytes)
    ↓ [Encrypted with Passphrase]
Ciphertext + IV + Tag (stored in DB)
    
Passphrase (32 bytes)
    ↓ [Encrypted with SERVER_AES_KEY]
PassEnc + IV2 + Tag2 (stored in DB)

SERVER_AES_KEY (32 bytes)
    ↓ [Stored in environment/KMS]
.env file or AWS KMS
```

## 📖 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register with email |
| GET | `/api/auth/activate` | Activate via magic link |
| POST | `/api/auth/set-password` | Set password after activation |
| POST | `/api/auth/login` | Login with email/password |

### OAuth
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/oauth/google` | Initiate Google OAuth |
| GET | `/api/oauth/google/callback` | Google OAuth callback |
| GET | `/api/oauth/github` | Initiate GitHub OAuth |
| GET | `/api/oauth/github/callback` | GitHub OAuth callback |

### Wallet (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/wallet/account` | Get Smart Account address |
| GET | `/api/wallet/balance` | Get account balance |
| POST | `/api/wallet/send` | Send UserOperation |
| GET | `/api/wallet/receipt` | Get transaction receipt |

See [API_DOCS.md](./API_DOCS.md) for detailed request/response examples.

## 🔧 Configuration

### Required Environment Variables

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=your_password
DATABASE_NAME=bridjet

# Security
JWT_SECRET=your-secret-key-min-32-chars
SERVER_AES_KEY=generate-with-script  # node scripts/generate-key.js

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Blockchain
CHAIN_ID=80001  # Polygon Mumbai
RPC_URL=https://rpc-mumbai.maticvigil.com
BUNDLER_URL=https://api.stackup.sh/v1/node/YOUR_API_KEY
ENTRY_POINT_ADDRESS=0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789
```

See `.env.example` for complete configuration options.

## 🧪 Testing

### Using the HTML Demo

1. Open `examples/client-demo.html` in your browser
2. Register with your email
3. Check email for magic link
4. Set password and explore wallet features

### Using curl

```bash
# Register
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"YourPassword123"}'
```

### Integration Example

```typescript
import { BridjetClient } from './examples/frontend-integration';

const client = new BridjetClient();

// Login
await client.login('user@example.com', 'password');

// Get Smart Account
const account = await client.getSmartAccount();
console.log('Address:', account.smartAccountAddress);

// Send transaction
const txHash = await client.sendTransaction(
  '0xRecipient...',
  ethers.parseEther('0.1').toString()
);
```

## 🔒 Security Best Practices

## 🔒 Security Best Practices

### Development
- ✅ Use `.env` file for all secrets
- ✅ Never commit `.env` to version control
- ✅ Generate strong `SERVER_AES_KEY` (32 bytes)
- ✅ Use app passwords for Gmail SMTP

### Production
- ⚠️ **CRITICAL**: Set `synchronize: false` in TypeORM
- ⚠️ Use AWS KMS, Google Secret Manager, or Azure Key Vault for `SERVER_AES_KEY`
- ⚠️ Enable HTTPS only (HSTS headers)
- ⚠️ Implement rate limiting on auth endpoints
- ⚠️ Set up monitoring and alerting (Sentry, DataDog)
- ⚠️ Regular database backups
- ⚠️ Rotate `SERVER_AES_KEY` quarterly
- ⚠️ Use separate databases per environment
- ⚠️ Enable database SSL connections
- ⚠️ Configure proper CORS origins

### Client-Side
- 🔐 Store private keys in encrypted storage
- 🔐 Never log or expose private keys
- 🔐 Clear sensitive data on logout
- 🔐 Use HTTPS for all API calls
- 🔐 Implement proper error handling
- 🔐 Consider hardware wallet integration for high-value operations

## 🚀 Production Deployment

### Pre-deployment Checklist

```bash
# 1. Update TypeORM config
# Set synchronize: false in src/app.module.ts

# 2. Build application
npm run build

# 3. Run database migrations
npm run typeorm migration:run

# 4. Set production environment
export NODE_ENV=production

# 5. Start with PM2 or similar
pm2 start dist/main.js --name bridjet-api
```

### Docker Deployment

```dockerfile
# Dockerfile example
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 4000
CMD ["node", "dist/main"]
```

### Recommended Infrastructure
- **Server**: AWS EC2, Google Cloud Run, DigitalOcean App Platform
- **Database**: AWS RDS PostgreSQL, Google Cloud SQL
- **Secrets**: AWS Secrets Manager, Google Secret Manager
- **Monitoring**: DataDog, New Relic, Sentry
- **CDN**: CloudFlare for DDoS protection

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details

## 🙏 Acknowledgments

- [NestJS](https://nestjs.com/) - Progressive Node.js framework
- [ERC-4337](https://eips.ethereum.org/EIPS/eip-4337) - Account Abstraction specification
- [ethers.js](https://ethers.org/) - Ethereum library
- [Stackup](https://www.stackup.sh/) - ERC-4337 Bundler provider
- [TypeORM](https://typeorm.io/) - ORM for TypeScript

## 📞 Support

- 📧 Email: support@bridjet.com (placeholder)
- 💬 Discord: [Join our community](#) (placeholder)
- 📖 Documentation: [docs.bridjet.com](#) (placeholder)
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/bridjet-back/issues)

---

**Built with ❤️ for the Ethereum community**
