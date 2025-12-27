// src/components/common/ProtectedRoute.jsx - FIXED VERSION
import React, { useEffect, useState, useRef } from "react";
import { Navigate, Outlet, useLocation, useParams, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { Box, Alert, Button } from "@mui/material";

import { useAuth } from "../../contexts/AuthContext";
import { useSnackbar } from "../../contexts/SnackbarContext";
import LoadingScreen from "../ui/LoadingScreen";
// REMOVED: import organizationApi from "../../api/organizationApi";

/**
 * Production-safe ProtectedRoute - FIXED: No circular dependency
 */
const ProtectedRoute = ({
  roles = [],
  permissions = [],
  requireOrganization = false,
  organizationRole = null,
  requireSubscription = false,
  subscriptionLevels = ["active", "trial"],
  redirectTo = "/auth/login",
  unauthorizedRedirectTo = "/unauthorized",
  organizationRedirectTo = "/select-organization",
  subscriptionRedirectTo = "/pricing",
}) => {
  const {
    loading,
    token,
    claims,
    currentUser,
    currentOrganization,
    axios, // Use axios from AuthContext instead of organizationApi
  } = useAuth();

  const { showWarning } = useSnackbar();
  const location = useLocation();
  const params = useParams();
  const navigate = useNavigate();

  const mountedRef = useRef(true);

  const [verifying, setVerifying] = useState(false);
  const [organizationAccess, setOrganizationAccess] = useState(null);
  const [subscriptionValid, setSubscriptionValid] = useState(true);

  const orgId = params.orgId || params.organizationId || currentOrganization?.id;

  /* -------------------------------
     Cleanup guard
  -------------------------------- */
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /* -------------------------------
     Organization verification - USING AXIOS DIRECTLY
  -------------------------------- */
  useEffect(() => {
    if (!requireOrganization || !token || !orgId) return;

    let cancelled = false;

    const verifyOrganization = async () => {
      try {
        setVerifying(true);

        // Use axios directly instead of organizationApi to avoid circular imports
        const accessRes = await axios.get(`/organizations/${orgId}/verify-access`);
        const hasAccess = accessRes?.data?.hasAccess ?? accessRes?.data?.access;

        if (!hasAccess) {
          setOrganizationAccess({ hasAccess: false });
          return;
        }

        setOrganizationAccess({ 
          hasAccess: true, 
          role: accessRes.data?.role 
        });

        if (requireSubscription) {
          const subRes = await axios.get(`/organizations/${orgId}/subscription`);
          const status = subRes?.data?.status;
          setSubscriptionValid(subscriptionLevels.includes(status));
        }
      } catch (err) {
        console.error("[ProtectedRoute] Organization verification failed", err);
        setOrganizationAccess({ hasAccess: false });
      } finally {
        if (!cancelled && mountedRef.current) {
          setVerifying(false);
        }
      }
    };

    verifyOrganization();
    return () => {
      cancelled = true;
    };
  }, [requireOrganization, requireSubscription, orgId, token, subscriptionLevels, axios]);

  /* -------------------------------
     Loading state
  -------------------------------- */
  if (loading || verifying) {
    return <LoadingScreen fullScreen />;
  }

  /* -------------------------------
     Public route passthrough
  -------------------------------- */
  const publicRoutes = [
    "/",
    "/auth/login",
    "/auth/register",
    "/auth/forgot-password",
    "/auth/reset-password",
    "/pricing",
    "/features",
    "/contact",
    "/privacy",
    "/terms",
    "/about",
  ];

  if (publicRoutes.some(r => location.pathname === r || location.pathname.startsWith(`${r}/`))) {
    return <Outlet />;
  }

  /* -------------------------------
     Authentication required
  -------------------------------- */
  if (!token || !currentUser) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  /* -------------------------------
     Role-based access (JWT claims)
  -------------------------------- */
  if (roles.length > 0) {
    const userRole = claims?.role || currentUser?.role;
    const allowed = roles.includes(userRole);
    if (!allowed) {
      return <Navigate to={unauthorizedRedirectTo} replace />;
    }
  }

  /* -------------------------------
     Permission-based access
  -------------------------------- */
  if (permissions.length > 0) {
    const userPerms = claims?.permissions || currentUser?.permissions || [];
    const allowed = permissions.every(p => userPerms.includes(p));
    if (!allowed) {
      return <Navigate to={unauthorizedRedirectTo} replace />;
    }
  }

  /* -------------------------------
     Organization required
  -------------------------------- */
  if (requireOrganization) {
    if (!orgId) {
      return <Navigate to={organizationRedirectTo} replace />;
    }

    if (organizationAccess && !organizationAccess.hasAccess) {
      return (
        <Box sx={{ p: 3, maxWidth: 600, mx: "auto", mt: 4 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => navigate("/organizations")}>
                View Organizations
              </Button>
            }
          >
            You don't have access to this organization.
          </Alert>
        </Box>
      );
    }

    if (organizationRole && organizationAccess?.role !== organizationRole) {
      return <Navigate to={unauthorizedRedirectTo} replace />;
    }

    if (requireSubscription && !subscriptionValid) {
      showWarning("Organization subscription is inactive");
      return <Navigate to={subscriptionRedirectTo} replace />;
    }
  }

  /* -------------------------------
     Access granted
  -------------------------------- */
  return <Outlet />;
};

ProtectedRoute.propTypes = {
  roles: PropTypes.arrayOf(PropTypes.string),
  permissions: PropTypes.arrayOf(PropTypes.string),
  requireOrganization: PropTypes.bool,
  organizationRole: PropTypes.string,
  requireSubscription: PropTypes.bool,
  subscriptionLevels: PropTypes.arrayOf(PropTypes.string),
  redirectTo: PropTypes.string,
  unauthorizedRedirectTo: PropTypes.string,
  organizationRedirectTo: PropTypes.string,
  subscriptionRedirectTo: PropTypes.string,
};

export default ProtectedRoute;
