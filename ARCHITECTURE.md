# 🏗️ Architecture & Flow Diagrams

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                            │
│  (React/Vue/Next.js or any SPA/Mobile App)                 │
└──────────────┬────────────────────────────┬─────────────────┘
               │                            │
               │ HTTP/HTTPS                 │ OAuth Redirect
               │                            │
┌──────────────▼────────────────────────────▼─────────────────┐
│                    Bridjet Backend API                       │
│              (NestJS + TypeORM + PostgreSQL)                │
│                                                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐           │
│  │   Auth     │  │   OAuth    │  │   Wallet   │           │
│  │  Module    │  │   Module   │  │   Module   │           │
│  └────────────┘  └────────────┘  └────────────┘           │
│                                                              │
│  ┌─────────────────────────────────────────────────┐       │
│  │            Shared Services                       │       │
│  │  • CryptoService (AES-256-GCM)                  │       │
│  │  • MailerService (SMTP/SendGrid)                │       │
│  │  • TasksService (Cleanup jobs)                  │       │
│  └─────────────────────────────────────────────────┘       │
└────────┬──────────────────┬──────────────────┬─────────────┘
         │                  │                  │
         │                  │                  │
┌────────▼────────┐ ┌──────▼──────┐  ┌───────▼─────────┐
│   PostgreSQL    │ │ OAuth       │  │  Blockchain     │
│   Database      │ │ Providers   │  │  (EVM Chains)   │
│                 │ │ • Google    │  │                 │
│ • Users         │ │ • GitHub    │  │ • RPC Node      │
│ • Wallets       │ │ • More...   │  │ • Bundler       │
│ • Registrations │ │             │  │ • Paymaster     │
└─────────────────┘ └─────────────┘  └─────────────────┘
```

## Email/Password Registration Flow

```
┌─────────┐                                         ┌─────────┐
│ Client  │                                         │ Server  │
└────┬────┘                                         └────┬────┘
     │                                                   │
     │  1. POST /auth/register                          │
     │     { email: "user@example.com" }                │
     ├──────────────────────────────────────────────────>│
     │                                                   │
     │                                              [Generate Keys]
     │                                              • privateKey (32B)
     │                                              • passphrase (32B)
     │                                                   │
     │                                              [Encrypt Private Key]
     │                                              • ciphertext = encrypt(
     │                                                  privateKey, passphrase)
     │                                                   │
     │                                              [Encrypt Passphrase]
     │                                              • passEnc = encrypt(
     │                                                  passphrase, SERVER_AES_KEY)
     │                                                   │
     │                                              [Save to DB]
     │                                              • registration record
     │                                              • expires in 10 min
     │                                                   │
     │                                              [Send Email]
     │                                              • magic link with token + p
     │                                                   │
     │  2. Response: { ok: true }                       │
     │<─────────────────────────────────────────────────┤
     │                                                   │
     │         [User checks email]                      │
     │         [Clicks magic link]                      │
     │                                                   │
     │  3. GET /auth/activate?token=xxx&p=yyy           │
     ├──────────────────────────────────────────────────>│
     │                                                   │
     │                                              [Decrypt Passphrase]
     │                                              • passphrase = decrypt(p,
     │                                                  SERVER_AES_KEY)
     │                                                   │
     │                                              [Decrypt Private Key]
     │                                              • privateKey = decrypt(
     │                                                  ciphertext, passphrase)
     │                                                   │
     │                                              [Create User & Wallet]
     │                                              • save to DB
     │                                              • mark token as used
     │                                                   │
     │  4. Response: {                                  │
     │       privateKey: "0xabc123...",                 │
     │       email: "user@example.com"                  │
     │     }                                             │
     │<─────────────────────────────────────────────────┤
     │                                                   │
     │  [Store privateKey securely!]                    │
     │                                                   │
     │  5. POST /auth/set-password                      │
     │     { email, password, privateKey }              │
     ├──────────────────────────────────────────────────>│
     │                                                   │
     │                                              [Hash Password]
     │                                              • bcrypt.hash(password)
     │                                                   │
     │                                              [Activate User]
     │                                              • user.isActive = true
     │                                                   │
     │                                              [Generate JWT]
     │                                                   │
     │  6. Response: { accessToken: "jwt..." }          │
     │<─────────────────────────────────────────────────┤
     │                                                   │
     │  [Store JWT token]                               │
     │  [User is now authenticated!]                    │
     │                                                   │
```

## OAuth Flow (Google/GitHub)

```
┌─────────┐                  ┌─────────┐                  ┌──────────┐
│ Client  │                  │ Server  │                  │  OAuth   │
│         │                  │         │                  │ Provider │
└────┬────┘                  └────┬────┘                  └────┬─────┘
     │                            │                            │
     │  1. Redirect to /oauth/google                          │
     ├───────────────────────────>│                            │
     │                            │                            │
     │                            │  2. Redirect to Google     │
     │                            ├───────────────────────────>│
     │                            │                            │
     │  3. Google Login Page                                  │
     │<────────────────────────────────────────────────────────┤
     │                            │                            │
     │  [User authorizes]         │                            │
     │                            │                            │
     │  4. Callback with code     │                            │
     ├────────────────────────────┼───────────────────────────>│
     │                            │                            │
     │                            │  5. Exchange code for user │
     │                            │<───────────────────────────┤
     │                            │                            │
     │                       [Find/Create User]               │
     │                       • check by provider+providerId   │
     │                       • or by email                    │
     │                            │                            │
     │                       [Generate/Retrieve Wallet]       │
     │                       • create privateKey if new       │
     │                       • decrypt existing if returning  │
     │                            │                            │
     │                       [Generate JWT]                   │
     │                            │                            │
     │  6. Redirect to frontend                               │
     │     ?token=jwt&pk=0xabc...│                            │
     │<───────────────────────────┤                            │
     │                            │                            │
     │  [Extract token and pk from URL]                       │
     │  [Store both securely]                                 │
     │  [User is authenticated!]                              │
     │                            │                            │
```

## Login Flow (Email/Password)

```
┌─────────┐                                         ┌─────────┐
│ Client  │                                         │ Server  │
└────┬────┘                                         └────┬────┘
     │                                                   │
     │  1. POST /auth/login                             │
     │     { email, password }                          │
     ├──────────────────────────────────────────────────>│
     │                                                   │
     │                                              [Find User]
     │                                              • by email
     │                                                   │
     │                                              [Verify Password]
     │                                              • bcrypt.compare()
     │                                                   │
     │                                              [Get Wallet]
     │                                              • find by userId
     │                                                   │
     │                                              [Decrypt Private Key]
     │                                              • decrypt passphrase
     │                                              • decrypt privateKey
     │                                                   │
     │                                              [Generate JWT]
     │                                                   │
     │  2. Response: {                                  │
     │       accessToken: "jwt...",                     │
     │       privateKey: "0xabc...",                    │
     │       user: { id, email, ... }                   │
     │     }                                             │
     │<─────────────────────────────────────────────────┤
     │                                                   │
     │  [Store JWT + privateKey]                        │
     │  [User is authenticated!]                        │
     │                                                   │
```

## ERC-4337 Smart Account Flow

```
┌─────────┐                                  ┌─────────┐                    ┌──────────┐
│ Client  │                                  │ Server  │                    │Blockchain│
└────┬────┘                                  └────┬────┘                    └────┬─────┘
     │                                            │                              │
     │  1. GET /wallet/account                   │                              │
     │     { privateKey }                         │                              │
     ├───────────────────────────────────────────>│                              │
     │                                            │                              │
     │                                       [Create EOA]                        │
     │                                       • from privateKey                   │
     │                                            │                              │
     │                                       [Calculate Smart Account Address]   │
     │                                       • call SimpleAccountFactory         │
     │                                       • getAddress(EOA, salt=0)           │
     │                                            ├─────────────────────────────>│
     │                                            │                              │
     │                                            │  Smart Account Address       │
     │                                            │<─────────────────────────────┤
     │                                            │                              │
     │  2. Response: {                           │                              │
     │       smartAccountAddress: "0x..."        │                              │
     │     }                                      │                              │
     │<───────────────────────────────────────────┤                              │
     │                                            │                              │
     │  3. POST /wallet/send                     │                              │
     │     { privateKey, to, value }             │                              │
     ├───────────────────────────────────────────>│                              │
     │                                            │                              │
     │                                       [Build UserOperation]               │
     │                                       • sender: smartAccountAddress       │
     │                                       • callData: execute(to, value)      │
     │                                       • gas estimates                     │
     │                                       • nonce from EntryPoint             │
     │                                            ├─────────────────────────────>│
     │                                            │  nonce                       │
     │                                            │<─────────────────────────────┤
     │                                            │                              │
     │                                       [Sign UserOperation]                │
     │                                       • hash UserOp                       │
     │                                       • sign with privateKey              │
     │                                            │                              │
     │                                       [Send to Bundler]                   │
     │                                       • eth_sendUserOperation             │
     │                                            ├─────────────────────────────>│
     │                                            │                         [Bundler]
     │                                            │                         • validate
     │                                            │                         • bundle
     │                                            │                         • submit
     │                                            │                              │
     │                                            │  userOpHash                  │
     │                                            │<─────────────────────────────┤
     │                                            │                              │
     │  4. Response: { userOpHash }              │                              │
     │<───────────────────────────────────────────┤                              │
     │                                            │                              │
     │  [Poll for receipt...]                    │                              │
     │                                            │                              │
```

## Data Encryption Layers

```
┌─────────────────────────────────────────────────────────────┐
│                   Encryption Layers                         │
│                                                             │
│  Layer 1: Private Key (32 bytes)                          │
│  ┌────────────────────────────────────────┐               │
│  │ 0xabc123...def (User's EOA key)       │               │
│  └───────────────┬────────────────────────┘               │
│                  │ AES-256-GCM                            │
│                  │ Key: Passphrase (32 bytes)             │
│                  │                                         │
│  Layer 2: Encrypted Private Key                           │
│  ┌───────────────▼────────────────────────┐               │
│  │ ciphertext + iv + tag                 │               │
│  │ (Stored in DB - wallets table)        │               │
│  └────────────────────────────────────────┘               │
│                                                             │
│  Layer 3: Passphrase Encryption                           │
│  ┌────────────────────────────────────────┐               │
│  │ passphrase (32 bytes, random)         │               │
│  └───────────────┬────────────────────────┘               │
│                  │ AES-256-GCM                            │
│                  │ Key: SERVER_AES_KEY                    │
│                  │                                         │
│  Layer 4: Encrypted Passphrase                            │
│  ┌───────────────▼────────────────────────┐               │
│  │ passEnc + iv2 + tag2                  │               │
│  │ (Stored in DB - wallets table)        │               │
│  └────────────────────────────────────────┘               │
│                                                             │
│  Layer 5: SERVER_AES_KEY                                  │
│  ┌────────────────────────────────────────┐               │
│  │ Environment Variable / KMS             │               │
│  │ (Never stored in database)             │               │
│  └────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────┘

Decryption Flow:
1. Read SERVER_AES_KEY from environment/KMS
2. Decrypt passphrase using SERVER_AES_KEY
3. Decrypt private key using passphrase
4. Return private key to client (one-time or on login)
```

## Database Schema

```sql
┌─────────────────────────────────────────────────────────────┐
│                    Users Table                              │
├──────────────┬──────────────┬───────────────────────────────┤
│ id           │ uuid         │ PRIMARY KEY                   │
│ email        │ varchar      │ UNIQUE                        │
│ password     │ varchar      │ bcrypt hash (nullable)        │
│ provider     │ enum         │ 'email' | 'google' | 'github' │
│ providerId   │ varchar      │ OAuth provider ID (nullable)  │
│ isActive     │ boolean      │ Email verified                │
│ name         │ varchar      │ User's name (nullable)        │
│ avatar       │ varchar      │ Profile picture URL (nullable)│
│ createdAt    │ timestamp    │                               │
│ updatedAt    │ timestamp    │                               │
└──────────────┴──────────────┴───────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   Wallets Table                             │
├────────────────────┬──────────┬──────────────────────────────┤
│ id                 │ uuid     │ PRIMARY KEY                  │
│ userId             │ uuid     │ FOREIGN KEY → users.id       │
│ ciphertext         │ text     │ Encrypted private key        │
│ iv                 │ text     │ IV for private key           │
│ tag                │ text     │ Auth tag for private key     │
│ passEnc            │ text     │ Encrypted passphrase         │
│ iv2                │ text     │ IV for passphrase            │
│ tag2               │ text     │ Auth tag for passphrase      │
│ smartAccountAddress│ varchar  │ ERC-4337 account (nullable)  │
│ deployed           │ boolean  │ If account is on-chain       │
│ createdAt          │ timestamp│                              │
└────────────────────┴──────────┴──────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                Registrations Table                          │
├──────────────┬──────────────┬───────────────────────────────┤
│ id           │ uuid         │ PRIMARY KEY                   │
│ tokenId      │ uuid         │ For magic link                │
│ email        │ varchar      │                               │
│ ciphertext   │ text         │ Temp encrypted private key    │
│ iv           │ text         │                               │
│ tag          │ text         │                               │
│ passEnc      │ text         │ Temp encrypted passphrase     │
│ iv2          │ text         │                               │
│ tag2         │ text         │                               │
│ expiresAt    │ timestamp    │ 10 minutes from creation      │
│ used         │ boolean      │ Token used flag               │
│ createdAt    │ timestamp    │                               │
└──────────────┴──────────────┴───────────────────────────────┘
```

## Security Boundaries

```
┌─────────────────────────────────────────────────────────────┐
│                   Trust Boundaries                          │
│                                                             │
│  🔒 Trusted Zone (Server)                                  │
│  ┌──────────────────────────────────────────────┐          │
│  │  • SERVER_AES_KEY (KMS/env)                 │          │
│  │  • Database credentials                      │          │
│  │  • OAuth secrets                             │          │
│  │  • Decryption operations                     │          │
│  │  • UserOperation signing                     │          │
│  └──────────────────────────────────────────────┘          │
│                                                             │
│  ⚠️  Semi-Trusted Zone (Database)                          │
│  ┌──────────────────────────────────────────────┐          │
│  │  • Encrypted private keys                   │          │
│  │  • Encrypted passphrases                    │          │
│  │  • User data                                │          │
│  │  ⚠️  Everything is encrypted!                │          │
│  └──────────────────────────────────────────────┘          │
│                                                             │
│  🌐 Untrusted Zone (Client)                               │
│  ┌──────────────────────────────────────────────┐          │
│  │  • Private key (received once)              │          │
│  │  • JWT token (session)                      │          │
│  │  • User must secure these!                  │          │
│  └──────────────────────────────────────────────┘          │
│                                                             │
│  Attack Vectors Mitigated:                                │
│  ✅ Database breach → Keys are encrypted                  │
│  ✅ Server compromise → Rotate SERVER_AES_KEY             │
│  ✅ MITM attacks → Use HTTPS                              │
│  ✅ Token replay → JWT expiration                         │
│  ✅ Brute force → Rate limiting + bcrypt                  │
└─────────────────────────────────────────────────────────────┘
```
