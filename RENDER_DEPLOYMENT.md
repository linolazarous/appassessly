# 🚀 Assessly Platform - Render Deployment Guide

This guide will help you deploy the Assessly Platform to Render with both frontend and backend services.

## 📋 Prerequisites

- GitHub account with your repository
- Render account (free tier works)
- MongoDB Atlas account (for database)

## 🏗️ Project Structure

```
assesslyplatform/
├── api/                    # Backend (Node.js/Express)
├── src/                    # Frontend source (React/Vite)
├── public/                 # Frontend static assets
├── render.yaml            # Render deployment configuration
├── package.json           # Frontend dependencies
├── vite.config.js         # Vite configuration
└── .env                   # Frontend environment variables (local)
```

## 🔧 Deployment Steps

### Step 1: Push to GitHub

```bash
git add .
git commit -m "Ready for Render deployment"
git push origin main
```

### Step 2: Set Up MongoDB Atlas

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Create a database user with username and password
4. Whitelist all IPs (0.0.0.0/0) for Render access
5. Get your connection string (looks like):
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/assessly?retryWrites=true&w=majority
   ```

### Step 3: Deploy Backend Service on Render

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure the service:
   - **Name**: `assesslyplatform` (or your preferred name)
   - **Environment**: `Node`
   - **Region**: Choose closest to your users
   - **Branch**: `main`
   - **Build Command**: `cd api && npm install`
   - **Start Command**: `cd api && npm start`
   - **Plan**: Free or paid

5. **Add Environment Variables** (CRITICAL):
   Click "Advanced" → "Add Environment Variable" and add these:

   ```
   NODE_ENV=production
   PORT=10000
   MONGODB_URI=<your-mongodb-connection-string>
   JWT_SECRET=<generate-random-secure-string-32-chars-min>
   JWT_REFRESH_SECRET=<generate-different-random-secure-string>
   FRONTEND_URL=<will-set-after-frontend-deployment>
   BACKEND_URL=<your-backend-url-will-be-shown-after-creation>
   ALLOWED_ORIGINS=<frontend-url>,<backend-url>,http://localhost:5173
   ```

   **Optional but recommended:**
   ```
   STRIPE_SECRET_KEY=<your-stripe-key>
   OPENAI_API_KEY=<your-openai-key>
   SMTP_USER=<your-email>
   SMTP_PASS=<your-email-app-password>
   GOOGLE_CLIENT_ID=<your-google-oauth-id>
   GOOGLE_CLIENT_SECRET=<your-google-oauth-secret>
   ```

6. Click "Create Web Service"
7. Wait for deployment (5-10 minutes)
8. Note your backend URL (e.g., `https://assesslyplatform-t49h.onrender.com`)

### Step 4: Deploy Frontend Service on Render

1. In Render Dashboard, click "New +" → "Static Site"
2. Connect the same GitHub repository
3. Configure the service:
   - **Name**: `assessly-frontend` (or your preferred name)
   - **Branch**: `main`
   - **Build Command**: `npm ci && npm run build`
   - **Publish Directory**: `dist`

4. **Add Environment Variables**:
   ```
   NODE_VERSION=20.19.0
   VITE_API_BASE_URL=<your-backend-url-from-step-3>
   ```

5. Click "Create Static Site"
6. Wait for deployment (3-5 minutes)
7. Note your frontend URL (e.g., `https://assessly-gedp.onrender.com`)

### Step 5: Update Backend Environment Variables

1. Go back to your backend service in Render Dashboard
2. Update these environment variables:
   ```
   FRONTEND_URL=<your-frontend-url-from-step-4>
   ALLOWED_ORIGINS=<your-frontend-url>,<your-backend-url>,http://localhost:5173
   ```
3. Save changes (this will trigger a redeploy)

### Step 6: Verify Deployment

1. **Test Backend**:
   - Visit `https://your-backend-url.onrender.com/health`
   - Should see: `{"success": true, "status": "healthy", ...}`
   - Visit `https://your-backend-url.onrender.com/api/docs` for API documentation

2. **Test Frontend**:
   - Visit `https://your-frontend-url.onrender.com`
   - Should see the Assessly platform homepage
   - Try creating an account and logging in

3. **Check CORS**:
   - Open browser console on frontend
   - Try making API calls
   - Should not see any CORS errors

## 🔐 Security Checklist

- [ ] MongoDB connection string is secure and not exposed in code
- [ ] JWT_SECRET is a strong random string (use password generator)
- [ ] JWT_REFRESH_SECRET is different from JWT_SECRET
- [ ] All sensitive API keys are set in Render Dashboard (not in code)
- [ ] ALLOWED_ORIGINS only includes your actual domains
- [ ] Database user has appropriate permissions (not admin)
- [ ] SMTP credentials are app-specific passwords (not main password)

## 📊 Required Environment Variables Summary

### Backend (Critical - Set in Render Dashboard)

| Variable | Required | Example | Where to Get |
|----------|----------|---------|--------------|
| `MONGODB_URI` | ✅ Yes | `mongodb+srv://user:pass@...` | MongoDB Atlas |
| `JWT_SECRET` | ✅ Yes | `random_32_char_string` | Password generator |
| `JWT_REFRESH_SECRET` | ✅ Yes | `different_random_string` | Password generator |
| `FRONTEND_URL` | ✅ Yes | `https://assessly-gedp.onrender.com` | Render frontend URL |
| `BACKEND_URL` | ✅ Yes | `https://assesslyplatform-t49h.onrender.com` | Render backend URL |

### Backend (Optional - For Additional Features)

| Variable | Required | Purpose |
|----------|----------|---------|
| `STRIPE_SECRET_KEY` | No | Payment processing |
| `OPENAI_API_KEY` | No | AI features |
| `SMTP_USER` | No | Email notifications |
| `SMTP_PASS` | No | Email notifications |
| `GOOGLE_CLIENT_ID` | No | Google OAuth login |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth login |

### Frontend (Set in Render Dashboard)

| Variable | Required | Example |
|----------|----------|---------|
| `VITE_API_BASE_URL` | ✅ Yes | `https://assesslyplatform-t49h.onrender.com` |
| `NODE_VERSION` | No | `20.19.0` |

## 🐛 Troubleshooting

### Backend Won't Start

1. Check logs in Render Dashboard
2. Verify MongoDB connection string is correct
3. Ensure all required environment variables are set
4. Check MongoDB Atlas network access (should allow 0.0.0.0/0)

### Frontend Build Fails

1. Check Node version matches (20.19.0)
2. Verify `VITE_API_BASE_URL` is set correctly
3. Check build logs for missing dependencies
4. Try local build: `npm ci && npm run build`

### CORS Errors

1. Verify `ALLOWED_ORIGINS` includes frontend URL
2. Check `FRONTEND_URL` is set correctly in backend
3. Ensure backend `CORS` configuration matches URLs
4. Check browser console for specific origin being blocked

### Database Connection Issues

1. Verify MongoDB connection string format
2. Check database user exists and has correct password
3. Verify IP whitelist includes 0.0.0.0/0 in MongoDB Atlas
4. Check MongoDB Atlas cluster is running

### API Calls Return 404

1. Verify backend URL is correct in frontend `.env`
2. Check API routes in backend logs
3. Ensure backend service is running (check health endpoint)
4. Verify frontend is using correct base URL

## 🔄 Redeployment

### Automatic Redeployment
- Both services auto-deploy when you push to the `main` branch
- Check "Auto-Deploy" is enabled in Render Dashboard

### Manual Redeployment
1. Go to Render Dashboard
2. Select the service
3. Click "Manual Deploy" → "Deploy latest commit"

## 📈 Monitoring

- **Backend Health**: `https://your-backend-url/health`
- **Backend Monitor**: `https://your-backend-url/api/monitor`
- **API Docs**: `https://your-backend-url/api/docs`
- **Render Dashboard**: View logs, metrics, and deployment history

## 🎯 Post-Deployment

1. **Test All Features**: Registration, login, assessments, etc.
2. **Set Up Custom Domain** (optional):
   - In Render Dashboard → Settings → Custom Domain
   - Add your domain and configure DNS
3. **Configure Email** (if using):
   - Set up SMTP credentials
   - Test email notifications
4. **Enable Analytics** (optional):
   - Add Google Analytics or similar
5. **Monitor Performance**:
   - Check backend `/api/monitor` endpoint
   - Monitor Render Dashboard metrics

## 📝 Important Notes

- Free tier services sleep after 15 minutes of inactivity
- First request after sleep may take 30-50 seconds
- Backend URL should ALWAYS be HTTPS (never HTTP)
- Frontend environment variables must be prefixed with `VITE_`
- Changes to environment variables trigger automatic redeployment

## 🆘 Support

- Render Documentation: https://render.com/docs
- MongoDB Atlas Support: https://support.mongodb.com
- Project Issues: Create an issue in your GitHub repository

## ✅ Deployment Checklist

Before going live:

- [ ] Backend service deployed and healthy
- [ ] Frontend service deployed and accessible
- [ ] MongoDB connection working
- [ ] All environment variables set correctly
- [ ] CORS configured properly
- [ ] User registration working
- [ ] User login working
- [ ] API endpoints responding correctly
- [ ] No console errors in frontend
- [ ] Email notifications working (if configured)
- [ ] Payment processing working (if configured)
- [ ] Custom domain configured (if desired)
- [ ] SSL/HTTPS enabled (automatic on Render)

---

**Congratulations! Your Assessly Platform is now live on Render! 🎉**

For questions or issues, refer to the troubleshooting section above or check the Render documentation.
