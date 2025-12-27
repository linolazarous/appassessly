#!/bin/bash

# 🔍 Assessly Platform - Pre-Deployment Verification Script
# Run this script before deploying to Render to catch common issues

echo "🚀 Assessly Platform - Pre-Deployment Verification"
echo "=================================================="
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ERRORS=0
WARNINGS=0

# Function to print status
print_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓${NC} $2"
    else
        echo -e "${RED}✗${NC} $2"
        ((ERRORS++))
    fi
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
    ((WARNINGS++))
}

print_info() {
    echo -e "ℹ️  $1"
}

# Check Node.js version
echo "1️⃣  Checking Node.js version..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    print_status 0 "Node.js installed: $NODE_VERSION"
    
    # Extract major version
    MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'v' -f2 | cut -d'.' -f1)
    if [ $MAJOR_VERSION -ge 18 ]; then
        print_status 0 "Node.js version is compatible (>= 18)"
    else
        print_status 1 "Node.js version should be >= 18.0.0"
    fi
else
    print_status 1 "Node.js not found"
fi
echo ""

# Check project structure
echo "2️⃣  Checking project structure..."
[ -d "api" ] && print_status 0 "Backend directory (api/) exists" || print_status 1 "Backend directory (api/) not found"
[ -d "src" ] && print_status 0 "Frontend directory (src/) exists" || print_status 1 "Frontend directory (src/) not found"
[ -f "render.yaml" ] && print_status 0 "render.yaml exists" || print_status 1 "render.yaml not found"
[ -f "package.json" ] && print_status 0 "Frontend package.json exists" || print_status 1 "Frontend package.json not found"
[ -f "api/package.json" ] && print_status 0 "Backend package.json exists" || print_status 1 "Backend package.json not found"
[ -f "vite.config.js" ] && print_status 0 "vite.config.js exists" || print_status 1 "vite.config.js not found"
echo ""

# Check environment files
echo "3️⃣  Checking environment configuration..."
if [ -f ".env" ]; then
    print_status 0 ".env file exists (frontend)"
    
    # Check for VITE_API_BASE_URL
    if grep -q "VITE_API_BASE_URL" .env; then
        BACKEND_URL=$(grep "VITE_API_BASE_URL" .env | cut -d'=' -f2)
        print_info "Backend URL configured: $BACKEND_URL"
        
        # Check if it's a placeholder
        if [[ $BACKEND_URL == *"localhost"* ]]; then
            print_warning "Backend URL points to localhost - update before deploying"
        fi
    else
        print_status 1 "VITE_API_BASE_URL not found in .env"
    fi
else
    print_warning ".env file not found (will use defaults)"
fi

if [ -f "api/.env" ]; then
    print_status 0 "api/.env file exists (backend)"
    
    # Check for critical variables (commented means they should be set in Render)
    if grep -q "FRONTEND_URL=" api/.env; then
        FRONTEND_URL=$(grep "FRONTEND_URL=" api/.env | cut -d'=' -f2)
        print_info "Frontend URL configured: $FRONTEND_URL"
    fi
    
    # Check if sensitive data is in the file (should be in Render instead)
    if grep -q "^MONGODB_URI=mongodb+srv://" api/.env; then
        print_warning "MONGODB_URI found in .env - should be set in Render Dashboard instead"
    fi
    
    if grep -q "^JWT_SECRET=[a-zA-Z0-9]" api/.env; then
        print_warning "JWT_SECRET found in .env - should be set in Render Dashboard instead"
    fi
else
    print_status 1 "api/.env file not found"
fi
echo ""

# Check dependencies
echo "4️⃣  Checking dependencies..."
if [ -f "package.json" ]; then
    if [ -d "node_modules" ]; then
        print_status 0 "Frontend node_modules exists"
    else
        print_warning "Frontend node_modules not found - run 'npm install'"
    fi
fi

if [ -f "api/package.json" ]; then
    if [ -d "api/node_modules" ]; then
        print_status 0 "Backend node_modules exists"
    else
        print_warning "Backend node_modules not found - run 'cd api && npm install'"
    fi
fi
echo ""

# Check for common issues
echo "5️⃣  Checking for common issues..."

# Check for hardcoded localhost URLs in source files
echo "   Scanning for hardcoded localhost URLs..."
LOCALHOST_COUNT=$(grep -r "localhost:300\|localhost:500\|localhost:800\|localhost:1000" src/ api/ --include="*.js" --include="*.jsx" --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l)
if [ $LOCALHOST_COUNT -eq 0 ]; then
    print_status 0 "No hardcoded localhost URLs found"
else
    print_warning "Found $LOCALHOST_COUNT hardcoded localhost URLs - review and use environment variables"
fi

# Check for console.log statements (optional warning)
CONSOLE_COUNT=$(grep -r "console.log\|console.error" src/ --include="*.js" --include="*.jsx" 2>/dev/null | wc -l)
if [ $CONSOLE_COUNT -gt 10 ]; then
    print_warning "Found $CONSOLE_COUNT console statements - consider removing for production"
fi

# Check .gitignore
if [ -f ".gitignore" ]; then
    print_status 0 ".gitignore exists"
    
    if grep -q "\.env" .gitignore; then
        print_status 0 ".env files are ignored in git"
    else
        print_status 1 ".env should be in .gitignore"
    fi
    
    if grep -q "node_modules" .gitignore; then
        print_status 0 "node_modules is ignored in git"
    else
        print_status 1 "node_modules should be in .gitignore"
    fi
else
    print_status 1 ".gitignore not found"
fi
echo ""

# Check build process
echo "6️⃣  Testing build process (optional - skip if already verified)..."
read -p "   Run frontend build test? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    print_info "Running frontend build..."
    if npm run build > /dev/null 2>&1; then
        print_status 0 "Frontend build successful"
        if [ -d "dist" ]; then
            print_status 0 "dist/ folder created"
            DIST_SIZE=$(du -sh dist/ | cut -f1)
            print_info "Build size: $DIST_SIZE"
        fi
    else
        print_status 1 "Frontend build failed - check errors"
    fi
else
    print_info "Skipping frontend build test"
fi
echo ""

# Summary
echo "=================================================="
echo "📊 Verification Summary"
echo "=================================================="
echo -e "Errors:   ${RED}$ERRORS${NC}"
echo -e "Warnings: ${YELLOW}$WARNINGS${NC}"
echo ""

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed! Ready for deployment.${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Push to GitHub: git push origin main"
    echo "2. Deploy backend on Render"
    echo "3. Deploy frontend on Render"
    echo "4. Set environment variables in Render Dashboard"
    echo ""
    echo "See RENDER_DEPLOYMENT.md for detailed instructions."
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠ Some warnings found. Review before deploying.${NC}"
    echo ""
    echo "You can proceed with deployment, but review the warnings above."
    exit 0
else
    echo -e "${RED}✗ Critical errors found. Fix before deploying.${NC}"
    echo ""
    echo "Fix the errors above before deploying to Render."
    exit 1
fi
