# Bridjet Backend API Documentation

## Overview

This is a complete ERC-4337 Account Abstraction backend with multiple authentication methods.

## Authentication Flow

### 1. Email/Password Registration

**Step 1: Register**
```bash
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com"
}
```

Response:
```json
{
  "ok": true,
  "message": "Check your email for activation link"
}
```

**Step 2: Click Magic Link in Email**

The user receives an email with a link like:
```
http://localhost:3000/activate?token=xxx&p=yyy
```

**Step 3: Activate Account**

Frontend calls:
```bash
GET /api/auth/activate?token=xxx&p=yyy
```

Response:
```json
{
  "privateKey": "0xabc123...",
  "email": "user@example.com",
  "userId": "uuid"
}
```

⚠️ **IMPORTANT**: Store the `privateKey` securely on the client side. It's only returned once!

**Step 4: Set Password**

```bash
POST /api/auth/set-password
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123",
  "privateKey": "0xabc123..."
}
```

Response:
```json
{
  "accessToken": "jwt-token-here"
}
```

### 2. Login

```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

Response:
```json
{
  "accessToken": "jwt-token-here",
  "privateKey": "0xabc123...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": null,
    "avatar": null
  }
}
```

### 3. OAuth (Google/GitHub)

**Google:**
```bash
# Redirect user to:
GET /api/oauth/google

# After Google auth, user is redirected to:
http://localhost:3000/auth/callback?token=jwt-token&pk=0xabc123...
```

**GitHub:**
```bash
# Redirect user to:
GET /api/oauth/github

# After GitHub auth, user is redirected to:
http://localhost:3000/auth/callback?token=jwt-token&pk=0xabc123...
```

## Wallet Operations (ERC-4337)

All wallet endpoints require JWT authentication via `Authorization: Bearer <token>` header.

### Get Smart Account Address

```bash
GET /api/wallet/account
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "privateKey": "0xabc123..."
}
```

Response:
```json
{
  "smartAccountAddress": "0x...",
  "userId": "uuid",
  "email": "user@example.com"
}
```

### Get Balance

```bash
GET /api/wallet/balance
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "smartAccountAddress": "0x..."
}
```

Response:
```json
{
  "balance": "1000000000000000000",
  "smartAccountAddress": "0x..."
}
```

### Send Transaction

```bash
POST /api/wallet/send
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "privateKey": "0xabc123...",
  "to": "0xRecipientAddress...",
  "value": "1000000000000000000",
  "data": "0x"
}
```

Response:
```json
{
  "userOpHash": "0x...",
  "message": "UserOperation sent successfully"
}
```

### Get Transaction Receipt

```bash
GET /api/wallet/receipt
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "userOpHash": "0x..."
}
```

Response:
```json
{
  "receipt": { ... },
  "userOpHash": "0x..."
}
```

## Security Best Practices

### Client Side

1. **Store Private Key Securely**
   - Use encrypted localStorage or secure enclave
   - Never send to any server except your backend
   - Consider using hardware wallets for production

2. **Store JWT Token**
   - Use httpOnly cookies or secure storage
   - Implement token refresh mechanism
   - Clear on logout

3. **HTTPS Only**
   - Always use HTTPS in production
   - Implement HSTS headers

### Server Side

1. **Rotate SERVER_AES_KEY**
   - Use environment-specific keys
   - Rotate regularly (quarterly)
   - Use KMS (AWS KMS, GCP KMS, etc.) in production

2. **Database Security**
   - Use strong database passwords
   - Enable SSL for database connections
   - Regular backups

3. **Rate Limiting**
   - Implement rate limiting on all endpoints
   - Especially on auth endpoints

4. **Monitoring**
   - Log all authentication attempts
   - Monitor for suspicious activity
   - Set up alerts

## Example Client Integration

```typescript
// Register new user
async function register(email: string) {
  const res = await fetch('http://localhost:4000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return res.json();
}

// Activate account (from magic link)
async function activate(token: string, p: string) {
  const res = await fetch(
    `http://localhost:4000/api/auth/activate?token=${token}&p=${encodeURIComponent(p)}`
  );
  const data = await res.json();
  
  // Store private key securely!
  localStorage.setItem('privateKey', data.privateKey);
  
  return data;
}

// Set password
async function setPassword(email: string, password: string, privateKey: string) {
  const res = await fetch('http://localhost:4000/api/auth/set-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, privateKey }),
  });
  const data = await res.json();
  
  // Store JWT token
  localStorage.setItem('token', data.accessToken);
  
  return data;
}

// Login
async function login(email: string, password: string) {
  const res = await fetch('http://localhost:4000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  
  // Store both token and private key
  localStorage.setItem('token', data.accessToken);
  localStorage.setItem('privateKey', data.privateKey);
  
  return data;
}

// Get Smart Account
async function getSmartAccount(privateKey: string) {
  const token = localStorage.getItem('token');
  const res = await fetch('http://localhost:4000/api/wallet/account', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ privateKey }),
  });
  return res.json();
}

// Send transaction
async function sendTransaction(to: string, value: string) {
  const token = localStorage.getItem('token');
  const privateKey = localStorage.getItem('privateKey');
  
  const res = await fetch('http://localhost:4000/api/wallet/send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ privateKey, to, value }),
  });
  return res.json();
}
```

## Testing

1. Start PostgreSQL
2. Copy `.env.example` to `.env` and configure
3. Generate SERVER_AES_KEY: `node scripts/generate-key.js`
4. Install dependencies: `npm install`
5. Start server: `npm run start:dev`
6. Test endpoints with Postman or curl

## Production Deployment

1. Set `synchronize: false` in TypeORM config
2. Run migrations properly
3. Use environment variables for all secrets
4. Enable HTTPS
5. Implement rate limiting
6. Set up monitoring and logging
7. Use KMS for SERVER_AES_KEY
8. Configure proper CORS
9. Set up database backups
10. Use a proper Bundler service (Pimlico, Stackup, etc.)
