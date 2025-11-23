# 🎯 Bridjet Backend - Quick Start in 5 Minutes

Get your ERC-4337 Account Abstraction backend running in minutes!

## Prerequisites Check

Before starting, make sure you have:
- ✅ Node.js 18+ installed (`node --version`)
- ✅ PostgreSQL 13+ installed and running
- ✅ A Gmail account (for sending emails)

## Step-by-Step Setup

### 1️⃣ Install Dependencies (1 min)

```bash
npm install
```

### 2️⃣ Generate Encryption Key (30 seconds)

```bash
node scripts/generate-key.js
```

Copy the generated key - you'll need it in the next step!

### 3️⃣ Configure Environment (2 mins)

Open `.env` file and update these **REQUIRED** fields:

```bash
# Database - Update if your PostgreSQL uses different credentials
DATABASE_PASSWORD=your_postgres_password

# JWT Secret - Generate a random string (min 32 chars)
JWT_SECRET=your-random-secret-key-here-min-32-characters

# Server AES Key - Paste the key from step 2
SERVER_AES_KEY=paste-the-key-generated-above

# Email - Setup Gmail App Password:
# 1. Go to https://myaccount.google.com/apppasswords
# 2. Create an app password
# 3. Paste it here
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
```

**Optional** (can be configured later):
- OAuth credentials (Google, GitHub)
- Blockchain configuration (use defaults for Mumbai testnet)

### 4️⃣ Create Database (30 seconds)

```bash
# Windows (PowerShell)
& 'C:\Program Files\PostgreSQL\15\bin\createdb.exe' bridjet

# Mac/Linux
createdb bridjet

# Or use psql
psql -U postgres -c "CREATE DATABASE bridjet;"
```

### 5️⃣ Start the Server (30 seconds)

```bash
npm run start:dev
```

You should see:
```
🚀 Bridjet Backend Server is running!

📍 API URL: http://localhost:4000/api
🔐 Auth: http://localhost:4000/api/auth
🌐 OAuth: http://localhost:4000/api/oauth
💼 Wallet: http://localhost:4000/api/wallet
```

## ✅ Test It!

### Option 1: Use the HTML Demo

1. Open `examples/client-demo.html` in your browser
2. Enter your email and click "Register"
3. Check your email for the activation link
4. Follow the flow!

### Option 2: Use curl

```bash
# Test registration
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"your-email@gmail.com\"}"
```

Expected response:
```json
{
  "ok": true,
  "message": "Check your email for activation link"
}
```

Check your email! 📧

## 🎉 You're Ready!

Your backend is now running and ready to:
- Register users with email
- Send magic links
- Generate ERC-4337 Smart Accounts
- Handle OAuth (when configured)

## 📚 Next Steps

1. **Read the full docs**: See [SETUP.md](./SETUP.md) for detailed configuration
2. **API documentation**: Check [API_DOCS.md](./API_DOCS.md) for all endpoints
3. **Configure OAuth**: Set up Google/GitHub authentication
4. **Blockchain setup**: Configure your preferred network and bundler
5. **Frontend integration**: Use `examples/frontend-integration.ts` as a guide

## 🆘 Common Issues

### "Cannot connect to database"
- Make sure PostgreSQL is running
- Check your DATABASE_PASSWORD in `.env`
- Verify database was created: `psql -U postgres -l`

### "Email not sending"
- Gmail: Make sure you're using an **App Password**, not your regular password
- Enable "Less secure app access" if needed (not recommended)
- Try a different SMTP provider (SendGrid, etc.)

### "Port 4000 already in use"
- Change the PORT in `.env` to something else (e.g., 4001)

### TypeScript errors
```bash
# Clean and reinstall
rm -rf node_modules dist
npm install
```

## 🔥 Production Ready?

Before deploying to production:

1. ⚠️ Set `synchronize: false` in `src/app.module.ts`
2. ⚠️ Use proper database migrations
3. ⚠️ Move `SERVER_AES_KEY` to AWS KMS or similar
4. ⚠️ Enable HTTPS
5. ⚠️ Configure rate limiting
6. ⚠️ Set up monitoring

See full production checklist in [SETUP.md](./SETUP.md)

## 💡 Tips

- **Development**: The server auto-reloads on file changes
- **Logs**: Check console for detailed error messages
- **Database**: Tables are auto-created in development mode
- **Testing**: Use Postman or the HTML demo for easy testing

---

**Need help?** Check the full documentation or open an issue!
