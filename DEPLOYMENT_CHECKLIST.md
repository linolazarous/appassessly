# ✅ Pre-Deployment Checklist

Use this checklist to ensure everything is ready before deploying to Render.

## 📋 Before You Start

### Prerequisites
- [ ] GitHub repository set up and code pushed
- [ ] Render account created (free tier is fine)
- [ ] MongoDB Atlas account and cluster created
- [ ] Basic understanding of environment variables

---

## 🔐 MongoDB Atlas Setup

- [ ] MongoDB Atlas cluster created
- [ ] Database user created with username and password
- [ ] Network Access: Whitelist `0.0.0.0/0` (allow all IPs)
- [ ] Connection string copied (format: `mongodb+srv://...`)
- [ ] Database name confirmed (default: `assessly`)

**Get your connection string:**
1. MongoDB Atlas Dashboard → Clusters
2. Click "Connect" → "Connect your application"
3. Copy the connection string
4. Replace `<username>` and `<password>` with your credentials

---

## 🔑 Generate Secrets

Generate secure random strings for JWT tokens:

### Method 1: Using Node.js
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Method 2: Using OpenSSL
```bash
openssl rand -hex 32
```

### Method 3: Online Generator
Use: https://generate-random.org/encryption-key-generator (256-bit)

**Required:**
- [ ] JWT_SECRET generated (save it)
- [ ] JWT_REFRESH_SECRET generated (must be different)

---

## 📦 Files Verification

Check that these files exist and are correct:

### Required Files
- [ ] `/render.yaml` exists and configured
- [ ] `/.env` exists with VITE_API_BASE_URL
- [ ] `/.env.production` exists
- [ ] `/package.json` has correct scripts
- [ ] `/vite.config.js` configured
- [ ] `/api/package.json` has correct scripts
- [ ] `/api/server.js` exists
- [ ] `/api/.env` exists (template only, sensitive data in Render)

### Documentation Files
- [ ] `/RENDER_DEPLOYMENT.md` - Full deployment guide
- [ ] `/ENV_VARIABLES.md` - Environment variables reference
- [ ] `/DEPLOYMENT_SUMMARY.md` - Quick summary
- [ ] `/verify-deployment.sh` - Verification script

---

## 🚀 Render Deployment Steps

### Step 1: Deploy Backend Service

#### Create Service
- [ ] Go to Render Dashboard
- [ ] Click "New +" → "Web Service"
- [ ] Connect GitHub repository
- [ ] Service name: `assesslyplatform` (or your choice)
- [ ] Environment: **Node**
- [ ] Region: Choose closest to users
- [ ] Branch: **main**

#### Configure Build & Start
- [ ] Build Command: `cd api && npm install`
- [ ] Start Command: `cd api && npm start`
- [ ] Plan: Free (or paid if needed)

#### Add Environment Variables
Click "Advanced" → Add these variables:

**REQUIRED:**
- [ ] `NODE_ENV` = `production`
- [ ] `PORT` = `10000`
- [ ] `MONGODB_URI` = (Your MongoDB connection string)
- [ ] `JWT_SECRET` = (Generated secret from above)
- [ ] `JWT_REFRESH_SECRET` = (Different generated secret)
- [ ] `FRONTEND_URL` = (Will set after frontend deployment)
- [ ] `BACKEND_URL` = (Will be shown after service creation)
- [ ] `ALLOWED_ORIGINS` = (Will update after both services created)

**OPTIONAL** (if using these features):
- [ ] `STRIPE_SECRET_KEY` = (Your Stripe key)
- [ ] `OPENAI_API_KEY` = (Your OpenAI key)
- [ ] `SMTP_USER` = (Your email)
- [ ] `SMTP_PASS` = (Your email app password)
- [ ] `GOOGLE_CLIENT_ID` = (Google OAuth)
- [ ] `GOOGLE_CLIENT_SECRET` = (Google OAuth)

#### Deploy Backend
- [ ] Click "Create Web Service"
- [ ] Wait for deployment (5-10 minutes)
- [ ] Note your backend URL (e.g., `https://yourapp.onrender.com`)
- [ ] Test health endpoint: `https://yourapp.onrender.com/health`

---

### Step 2: Deploy Frontend Service

#### Create Service
- [ ] Go to Render Dashboard
- [ ] Click "New +" → "Static Site"
- [ ] Connect same GitHub repository
- [ ] Service name: `assessly-frontend` (or your choice)
- [ ] Branch: **main**

#### Configure Build
- [ ] Build Command: `npm ci && npm run build`
- [ ] Publish Directory: `dist`

#### Add Environment Variables
- [ ] `VITE_API_BASE_URL` = (Your backend URL from Step 1)
- [ ] `NODE_VERSION` = `20.19.0`

#### Deploy Frontend
- [ ] Click "Create Static Site"
- [ ] Wait for deployment (3-5 minutes)
- [ ] Note your frontend URL (e.g., `https://yoursite.onrender.com`)
- [ ] Open URL in browser to verify

---

### Step 3: Update Backend URLs

Now that you have both URLs:

- [ ] Go back to backend service in Render Dashboard
- [ ] Navigate to "Environment" tab
- [ ] Update `FRONTEND_URL` = (Your frontend URL from Step 2)
- [ ] Update `ALLOWED_ORIGINS` = `<frontend-url>,<backend-url>,http://localhost:5173`
- [ ] Click "Save Changes"
- [ ] Wait for automatic redeploy (2-3 minutes)

---

## ✅ Post-Deployment Verification

### Backend Health Check
- [ ] Visit: `https://your-backend-url.onrender.com/health`
- [ ] Should return: `{"success": true, "status": "healthy", "database": "connected"}`

### API Documentation
- [ ] Visit: `https://your-backend-url.onrender.com/api/docs`
- [ ] Swagger UI should load with all API endpoints

### Frontend Check
- [ ] Visit: `https://your-frontend-url.onrender.com`
- [ ] Homepage loads without errors
- [ ] Open browser console (F12)
- [ ] Check for errors (should be none)

### CORS Verification
- [ ] Open frontend in browser
- [ ] Open Network tab in DevTools
- [ ] Try registering a new user
- [ ] Check API calls in Network tab
- [ ] Verify no CORS errors

### Database Connection
- [ ] Check backend logs in Render Dashboard
- [ ] Look for: `✅ MongoDB Connected Successfully`
- [ ] Try creating a user account
- [ ] Verify data appears in MongoDB Atlas

---

## 🧪 Feature Testing

Test all core features:

### Authentication
- [ ] User registration works
- [ ] Email validation works
- [ ] Login works
- [ ] Logout works
- [ ] Token refresh works (stay logged in)

### Assessments
- [ ] Can create new assessment
- [ ] Can edit assessment
- [ ] Can delete assessment
- [ ] Can take assessment
- [ ] Results display correctly

### Dashboard
- [ ] Dashboard loads
- [ ] Statistics display correctly
- [ ] User profile accessible
- [ ] Settings work

---

## 🔧 Optional Features Configuration

If you plan to use these features:

### Stripe Payments
- [ ] Stripe secret key added to backend
- [ ] Test payment flow
- [ ] Verify webhook endpoint (if using)

### AI Features
- [ ] OpenAI API key added
- [ ] Test AI-powered features
- [ ] Verify API quota/limits

### Email Notifications
- [ ] SMTP credentials added
- [ ] Test email sending
- [ ] Verify email templates

### Google OAuth
- [ ] Google OAuth credentials added
- [ ] Test Google login
- [ ] Verify callback URL

---

## 📊 Monitoring Setup

### Render Dashboard
- [ ] Bookmark your service URLs
- [ ] Check "Metrics" tab for performance
- [ ] Set up notifications (Settings → Notifications)
- [ ] Enable auto-deploy if desired

### Backend Monitoring
- [ ] Visit: `https://your-backend-url/api/monitor`
- [ ] Bookmark for quick access
- [ ] Check memory usage
- [ ] Verify response times

### Custom Domain (Optional)
- [ ] Purchase domain (if needed)
- [ ] Add custom domain in Render
- [ ] Configure DNS records
- [ ] Wait for SSL certificate (automatic)
- [ ] Update environment variables with new URLs

---

## 🐛 Troubleshooting

If something isn't working:

### Backend Issues
- [ ] Check logs in Render Dashboard
- [ ] Verify MongoDB connection string
- [ ] Check environment variables are set
- [ ] Verify MongoDB network access (0.0.0.0/0)
- [ ] Test health endpoint

### Frontend Issues
- [ ] Check browser console for errors
- [ ] Verify VITE_API_BASE_URL is correct
- [ ] Check Network tab for failed requests
- [ ] Verify build completed successfully
- [ ] Clear browser cache and reload

### CORS Errors
- [ ] Verify ALLOWED_ORIGINS includes both URLs
- [ ] Check FRONTEND_URL is set in backend
- [ ] Ensure no trailing slashes in URLs
- [ ] Verify CORS middleware is active

### Database Connection Failed
- [ ] Check MongoDB Atlas cluster is running
- [ ] Verify connection string format
- [ ] Check database user credentials
- [ ] Verify IP whitelist (0.0.0.0/0)
- [ ] Test connection from backend logs

---

## 📝 Important Notes

### Free Tier Limitations
- ⚠️ Services sleep after 15 minutes of inactivity
- ⚠️ First request after sleep takes 30-50 seconds
- ⚠️ Limited to 750 hours/month (shared across services)

### Environment Variables
- ✅ Changes trigger automatic redeploy
- ✅ Frontend variables MUST start with `VITE_`
- ✅ Backend variables are available immediately after redeploy
- ⚠️ Never commit sensitive values to Git

### Security Best Practices
- ✅ Use strong, unique JWT secrets
- ✅ Keep sensitive data in Render Dashboard only
- ✅ Use environment-specific email passwords (app passwords)
- ✅ Regularly rotate secrets
- ✅ Monitor for unusual activity

---

## 🎉 Success Criteria

Your deployment is successful when:

- [x] Backend health check shows "healthy" and "connected"
- [x] Frontend loads without errors
- [x] Users can register and login
- [x] Database operations work
- [x] No CORS errors in browser console
- [x] API documentation is accessible
- [x] All tested features work correctly

---

## 📚 Additional Resources

- **Full Deployment Guide**: `RENDER_DEPLOYMENT.md`
- **Environment Variables**: `ENV_VARIABLES.md`
- **Quick Summary**: `DEPLOYMENT_SUMMARY.md`
- **Verification Script**: Run `./verify-deployment.sh`

### External Documentation
- [Render Documentation](https://render.com/docs)
- [MongoDB Atlas Docs](https://docs.atlas.mongodb.com)
- [Vite Documentation](https://vitejs.dev)
- [Express.js Guide](https://expressjs.com)

---

## ✨ Next Steps After Deployment

1. **Test Thoroughly**
   - Register multiple test accounts
   - Test all features
   - Check different user roles
   - Test on mobile devices

2. **Configure Analytics** (Optional)
   - Add Google Analytics
   - Set up error tracking
   - Monitor user behavior

3. **Set Up Backups**
   - Enable MongoDB Atlas backups
   - Export important data regularly
   - Document recovery procedures

4. **Performance Optimization**
   - Monitor response times
   - Check database query performance
   - Optimize if needed

5. **Scale When Ready**
   - Upgrade to paid plans for better performance
   - Enable auto-scaling
   - Consider CDN for assets

---

**🎯 You're ready to deploy! Follow this checklist step by step for a smooth deployment.**

For detailed instructions, refer to `RENDER_DEPLOYMENT.md`

Good luck! 🚀
