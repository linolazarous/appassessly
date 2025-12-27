# ⚙️ Environment Variables Reference

## 🔴 CRITICAL - Must Set in Render Dashboard

These variables MUST be set for the application to work:

### Backend Service

```bash
# Database
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/assessly?retryWrites=true&w=majority

# Authentication
JWT_SECRET=your_super_secure_random_string_at_least_32_characters_long
JWT_REFRESH_SECRET=another_different_super_secure_random_string

# URLs
FRONTEND_URL=https://assessly-gedp.onrender.com
BACKEND_URL=https://assesslyplatform-t49h.onrender.com
ALLOWED_ORIGINS=https://assessly-gedp.onrender.com,https://assesslyplatform-t49h.onrender.com,http://localhost:5173

# Server
NODE_ENV=production
PORT=10000
```

### Frontend Service

```bash
# API Configuration
VITE_API_BASE_URL=https://assesslyplatform-t49h.onrender.com

# Build Configuration
NODE_VERSION=20.19.0
```

---

## 🟡 OPTIONAL - Add if using these features

### Stripe Payment Integration

```bash
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
STRIPE_BASIC_PRICE_ID=price_xxx
STRIPE_PROFESSIONAL_PRICE_ID=price_xxx
STRIPE_ENTERPRISE_PRICE_ID=price_xxx
```

### OpenAI / AI Features

```bash
OPENAI_API_KEY=sk-your_openai_api_key_here
AI_MODEL=gpt-4o-mini
AI_TEMPERATURE=0.7
AI_MAX_TOKENS=4096
```

### Email Notifications (Gmail Example)

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-email@gmail.com
SMTP_PASS=your_app_specific_password
SMTP_SECURE=true
EMAIL_SENDER="Assessly <no-reply@assessly.com>"
```

### Google OAuth Login

```bash
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_CALLBACK_URL=https://assesslyplatform-t49h.onrender.com/api/v1/auth/google/callback
```

---

## 📝 How to Set Environment Variables in Render

### For Backend Service (Web Service):

1. Go to Render Dashboard
2. Select your backend service (assesslyplatform)
3. Click "Environment" in the left sidebar
4. Click "Add Environment Variable"
5. Add each variable one by one:
   - **Key**: Variable name (e.g., `MONGODB_URI`)
   - **Value**: Variable value (e.g., your MongoDB connection string)
6. Click "Save Changes"
7. Service will automatically redeploy with new variables

### For Frontend Service (Static Site):

1. Go to Render Dashboard
2. Select your frontend service (assessly-frontend)
3. Click "Environment" in the left sidebar
4. Click "Add Environment Variable"
5. Add each variable (must start with `VITE_`)
6. Click "Save Changes"
7. Service will automatically redeploy

---

## 🔒 Security Best Practices

### Generating Secure Secrets

**JWT_SECRET and JWT_REFRESH_SECRET:**
```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Using OpenSSL
openssl rand -hex 32

# Or use an online generator (make sure it's secure):
# https://generate-random.org/encryption-key-generator
```

### Gmail App Password (for SMTP)

1. Enable 2-factor authentication on your Google account
2. Go to https://myaccount.google.com/apppasswords
3. Generate an app password for "Mail"
4. Use this password in `SMTP_PASS` (not your regular Gmail password)

### MongoDB Connection String

1. Never commit to Git
2. Use strong database user password
3. Format: `mongodb+srv://username:password@cluster.xxxxx.mongodb.net/assessly?retryWrites=true&w=majority`
4. Whitelist IP: `0.0.0.0/0` in MongoDB Atlas (for Render access)

---

## ✅ Verification Checklist

After setting environment variables:

### Backend Verification

```bash
# Test health endpoint
curl https://assesslyplatform-t49h.onrender.com/health

# Should return:
# {"success": true, "status": "healthy", "database": "connected", ...}
```

### Frontend Verification

1. Open browser console on frontend
2. Check for environment variables:
```javascript
console.log(import.meta.env.VITE_API_BASE_URL)
// Should show: https://assesslyplatform-t49h.onrender.com
```

3. Check network tab for API calls
   - Should call correct backend URL
   - Should not have CORS errors

### Database Connection Verification

Check backend logs in Render Dashboard:
```
✅ MongoDB Connected Successfully
```

---

## 🐛 Common Issues

### Issue: "CORS policy: Origin not allowed"

**Solution:**
```bash
# Make sure ALLOWED_ORIGINS includes your frontend URL
ALLOWED_ORIGINS=https://assessly-gedp.onrender.com,https://assesslyplatform-t49h.onrender.com
```

### Issue: "Failed to connect to MongoDB"

**Solutions:**
1. Check MongoDB connection string format
2. Verify username and password are URL-encoded
3. Check IP whitelist in MongoDB Atlas (should be 0.0.0.0/0)
4. Verify database name in connection string

### Issue: "JWT must be provided"

**Solution:**
```bash
# Ensure JWT_SECRET is set in backend
JWT_SECRET=your_32_character_minimum_secret_key
```

### Issue: Frontend can't reach backend

**Solutions:**
1. Verify `VITE_API_BASE_URL` is correct
2. Check backend URL in browser (should be accessible)
3. Verify backend service is running (check health endpoint)
4. Check for typos in URLs

---

## 🔄 Updating Environment Variables

### Important Notes:

1. ⚠️ Changing environment variables triggers a **redeploy**
2. The service will restart (2-5 minutes downtime)
3. Old environment variables are replaced (not merged)
4. Frontend variables MUST start with `VITE_`

### Update Process:

1. Go to service → Environment
2. Edit or add variables
3. Click "Save Changes"
4. Wait for automatic redeploy
5. Verify changes in service logs

---

## 📋 Complete Environment Variables Template

Copy this template and fill in your values:

```bash
# ============================================
# BACKEND SERVICE ENVIRONMENT VARIABLES
# ============================================

# Database (REQUIRED)
MONGODB_URI=

# Authentication (REQUIRED)
JWT_SECRET=
JWT_REFRESH_SECRET=

# URLs (REQUIRED)
FRONTEND_URL=https://assessly-gedp.onrender.com
BACKEND_URL=https://assesslyplatform-t49h.onrender.com
ALLOWED_ORIGINS=https://assessly-gedp.onrender.com,https://assesslyplatform-t49h.onrender.com,http://localhost:5173

# Server (REQUIRED)
NODE_ENV=production
PORT=10000

# Stripe (OPTIONAL)
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

# OpenAI (OPTIONAL)
OPENAI_API_KEY=

# Email (OPTIONAL)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_SECURE=true

# Google OAuth (OPTIONAL)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=https://assesslyplatform-t49h.onrender.com/api/v1/auth/google/callback

# ============================================
# FRONTEND SERVICE ENVIRONMENT VARIABLES
# ============================================

# API (REQUIRED)
VITE_API_BASE_URL=https://assesslyplatform-t49h.onrender.com

# Build (OPTIONAL)
NODE_VERSION=20.19.0
```

---

**Need Help?** Refer to RENDER_DEPLOYMENT.md for detailed setup instructions.
