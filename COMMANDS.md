# 🛠️ Useful Commands & Scripts

## Development Commands

### Start Development Server
```bash
# Start with hot-reload
npm run start:dev

# Start with debug mode
npm run start:debug
```

### Build & Production
```bash
# Build for production
npm run build

# Start production server
npm run start:prod

# Build and start
npm run build && npm run start:prod
```

### Code Quality
```bash
# Format code with Prettier
npm run format

# Lint code with ESLint
npm run lint

# Fix linting issues automatically
npm run lint -- --fix
```

### Testing
```bash
# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:cov

# Run e2e tests
npm run test:e2e
```

## Database Commands

### PostgreSQL Commands
```bash
# Create database
createdb bridjet

# Drop database
dropdb bridjet

# Connect to database
psql -U postgres -d bridjet

# List all databases
psql -U postgres -l

# Backup database
pg_dump bridjet > backup.sql

# Restore database
psql bridjet < backup.sql
```

### TypeORM Commands
```bash
# Generate migration
npm run typeorm migration:generate -- -n MigrationName

# Run migrations
npm run typeorm migration:run

# Revert last migration
npm run typeorm migration:revert

# Show migration status
npm run typeorm migration:show
```

## Utility Scripts

### Generate Encryption Key
```bash
# Generate SERVER_AES_KEY
node scripts/generate-key.js

# Quick generate in PowerShell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Generate JWT Secret
```bash
# Generate random 64-char string
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Test Email Configuration
```javascript
// Create test-email.js
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: 'your-email@gmail.com',
    pass: 'your-app-password',
  },
});

transporter.sendMail({
  from: 'noreply@bridjet.com',
  to: 'your-email@gmail.com',
  subject: 'Test Email',
  text: 'If you receive this, SMTP is working!',
}, (err, info) => {
  if (err) console.error('Error:', err);
  else console.log('Success:', info);
});

// Run it
node test-email.js
```

## API Testing Commands

### Using curl

#### Register User
```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com"}'
```

#### Login
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"YourPassword123"}'
```

#### Get Smart Account (with JWT)
```bash
# Save token from login response
TOKEN="your-jwt-token-here"

curl -X GET http://localhost:4000/api/wallet/account \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"privateKey":"0xabc123..."}'
```

### Using PowerShell

#### Register User
```powershell
$body = @{
    email = "user@example.com"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:4000/api/auth/register" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

#### Login
```powershell
$body = @{
    email = "user@example.com"
    password = "YourPassword123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:4000/api/auth/login" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body

# Save token
$token = $response.accessToken
```

#### Get Smart Account
```powershell
$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

$body = @{
    privateKey = "0xabc123..."
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:4000/api/wallet/account" `
  -Method Get `
  -Headers $headers `
  -Body $body
```

## Docker Commands

### Build Docker Image
```bash
# Build image
docker build -t bridjet-backend .

# Run container
docker run -p 4000:4000 --env-file .env bridjet-backend
```

### Docker Compose
```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f

# Rebuild and start
docker-compose up -d --build
```

## Monitoring & Debugging

### Check Server Health
```bash
# Check if server is running
curl http://localhost:4000/api

# Check with verbose output
curl -v http://localhost:4000/api
```

### Database Inspection
```sql
-- Connect to database
psql -U postgres -d bridjet

-- List tables
\dt

-- View users
SELECT id, email, provider, "isActive" FROM users;

-- View wallets
SELECT "userId", "smartAccountAddress", deployed FROM wallets;

-- View registrations
SELECT email, "expiresAt", used FROM registrations;

-- Count users by provider
SELECT provider, COUNT(*) FROM users GROUP BY provider;

-- Exit psql
\q
```

### View Logs
```bash
# Development logs (console)
npm run start:dev

# Production logs with PM2
pm2 logs bridjet-api

# Save logs to file
npm run start:prod 2>&1 | tee server.log
```

## Maintenance Commands

### Clean Up Expired Registrations
```sql
-- Manual cleanup (runs automatically via cron)
DELETE FROM registrations WHERE "expiresAt" < NOW();
```

### Reset Development Database
```bash
# Drop and recreate
dropdb bridjet && createdb bridjet

# Restart server (auto-sync will create tables)
npm run start:dev
```

### Full Project Reset
```bash
# Remove dependencies and build
rm -rf node_modules dist

# Clean install
npm install

# Rebuild
npm run build
```

## Production Deployment Commands

### Deploy to Server
```bash
# Build locally
npm run build

# Copy to server (example with scp)
scp -r dist package.json .env user@server:/app/

# On server
cd /app
npm ci --only=production
pm2 start dist/main.js --name bridjet-api
```

### Environment Management
```bash
# Copy production env
cp .env.production .env

# Verify env variables
node -e "require('dotenv').config(); console.log(process.env.DATABASE_HOST)"
```

### Database Migration (Production)
```bash
# Run migrations only (never use synchronize in production!)
npm run typeorm migration:run

# If something goes wrong, revert
npm run typeorm migration:revert
```

## Useful One-Liners

### Quick Database Check
```bash
psql -U postgres -d bridjet -c "SELECT COUNT(*) FROM users;"
```

### Check All Ports in Use
```bash
# Windows PowerShell
netstat -ano | findstr :4000

# Mac/Linux
lsof -i :4000
```

### Kill Process on Port
```bash
# Windows PowerShell (get PID from netstat above)
Stop-Process -Id <PID> -Force

# Mac/Linux
kill -9 $(lsof -t -i:4000)
```

### Quick Environment Test
```bash
# Test if all required env vars are set
node -e "
const required = ['DATABASE_HOST', 'JWT_SECRET', 'SERVER_AES_KEY', 'SMTP_USER'];
require('dotenv').config();
required.forEach(key => {
  console.log(key + ':', process.env[key] ? '✓' : '✗ MISSING');
});
"
```

### Generate Random Test User
```bash
node -e "
const email = 'test' + Date.now() + '@example.com';
const password = require('crypto').randomBytes(8).toString('hex');
console.log('Email:', email);
console.log('Password:', password);
"
```

## Troubleshooting Commands

### Check Node Version
```bash
node --version  # Should be 18+
npm --version
```

### Check PostgreSQL Status
```bash
# Windows
Get-Service postgresql*

# Mac
brew services list | grep postgresql

# Linux
systemctl status postgresql
```

### Check Port Availability
```bash
# PowerShell
Test-NetConnection -ComputerName localhost -Port 4000

# Bash
nc -zv localhost 4000
```

### Verify Dependencies
```bash
# Check for outdated packages
npm outdated

# Check for security vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix
```

## Performance Commands

### Load Testing
```bash
# Install artillery
npm install -g artillery

# Create test config (artillery.yml)
# Then run load test
artillery run artillery.yml
```

### Database Performance
```sql
-- Check slow queries
SELECT * FROM pg_stat_statements 
ORDER BY total_time DESC 
LIMIT 10;

-- Check database size
SELECT pg_size_pretty(pg_database_size('bridjet'));

-- Check table sizes
SELECT 
  relname as table_name,
  pg_size_pretty(pg_total_relation_size(relid)) as total_size
FROM pg_catalog.pg_statio_user_tables
ORDER BY pg_total_relation_size(relid) DESC;
```

---

**💡 Tip**: Save frequently used commands as npm scripts in package.json or as shell aliases!
