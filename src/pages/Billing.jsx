// src/pages/Billing.jsx
import React, { useState, useEffect, useCallback, Suspense } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Divider,
  Chip,
  Grid,
  Container,
  IconButton,
  Tooltip,
  alpha,
  useTheme,
  Breadcrumbs,
  Link as MuiLink,
} from '@mui/material';
import {
  ArrowBack,
  Receipt,
  CreditCard,
  Refresh,
  Upgrade,
  Business,
  CheckCircle,
  Warning,
  Error as ErrorIcon,
  Download,
} from '@mui/icons-material';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useSnackbar } from '../contexts/SnackbarContext';
import billingApi from '../api/billingApi';
import organizationApi from '../api/organizationApi';

/* =====================================================
   Small loader for Suspense
===================================================== */
const ComponentLoader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
    <CircularProgress />
  </Box>
);

/* =====================================================
   PlanCard Component
===================================================== */
const PlanCard = ({ plan, subscription, loading, organizationId, onUpgrade }) => {
  const theme = useTheme();
  const { showError } = useSnackbar();

  const isActive = subscription?.status === 'active';
  const isPastDue = subscription?.status === 'past_due';
  const isTrialing = subscription?.status === 'trialing';

  const getStatusColor = () => {
    switch (subscription?.status) {
      case 'active': return 'success';
      case 'trialing': return 'info';
      case 'past_due': return 'warning';
      case 'canceled': return 'error';
      default: return 'default';
    }
  };

  const getStatusIcon = () => {
    switch (subscription?.status) {
      case 'active': return <CheckCircle fontSize="small" />;
      case 'trialing': return <Warning fontSize="small" />;
      case 'past_due': return <Warning fontSize="small" />;
      case 'canceled': return <ErrorIcon fontSize="small" />;
      default: return null;
    }
  };

  const handleDownloadInvoice = async () => {
    try {
      const response = await billingApi.downloadLatestInvoice(organizationId);
      if (response.success && response.data.url) {
        window.open(response.data.url, '_blank');
      }
    } catch (error) {
      showError('Failed to download invoice');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount, currency = 'usd') =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: 0,
    }).format(amount / 100);

  return (
    <Card elevation={2} sx={{ borderRadius: 2, border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}` }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h6" gutterBottom>Current Plan</Typography>
            <Typography variant="body2" color="text.secondary">Manage your subscription and billing details</Typography>
          </Box>
          <Box>
            <Chip label={subscription?.status || 'inactive'} color={getStatusColor()} icon={getStatusIcon()} size="small" sx={{ textTransform: 'capitalize' }} />
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1">Plan: {plan?.name || 'Free Tier'}</Typography>
          <Typography variant="body2">
            Current Period: {subscription?.currentPeriodStart ? formatDate(subscription.currentPeriodStart) : 'N/A'} - {subscription?.currentPeriodEnd ? formatDate(subscription.currentPeriodEnd) : 'N/A'}
          </Typography>
        </Box>

        {subscription?.amount && (
          <Box sx={{ mb: 3, p: 2, bgcolor: alpha(theme.palette.primary.light, 0.1), borderRadius: 1 }}>
            <Typography variant="subtitle2">Billing Details</Typography>
            <Typography>
              Amount: {formatCurrency(subscription.amount, subscription.currency)} / {subscription.interval}
            </Typography>
            <Typography>Next Billing: {subscription.currentPeriodEnd ? formatDate(subscription.currentPeriodEnd) : 'N/A'}</Typography>
          </Box>
        )}

        <Divider sx={{ my: 3 }} />

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {isActive && (
            <Button variant="outlined" color="secondary" fullWidth onClick={handleDownloadInvoice} disabled={loading} startIcon={<Download />}>
              Download Latest Invoice
            </Button>
          )}

          {!isActive && (
            <Button variant="contained" color="primary" fullWidth onClick={() => onUpgrade('price_premium_monthly')} disabled={loading}>
              Upgrade to Premium
            </Button>
          )}

          <Button variant="outlined" color="inherit" fullWidth onClick={() => window.open('mailto:assesslyinc@gmail.com', '_blank')} startIcon={<Business />}>
            Contact Sales (Enterprise)
          </Button>
        </Box>

        {subscription?.trialEnd && isTrialing && (
          <Alert severity="info" sx={{ mt: 3 }}>Trial ends on {formatDate(subscription.trialEnd)}</Alert>
        )}

        {isPastDue && (
          <Alert severity="warning" sx={{ mt: 3 }}>Your payment is past due. Please update your payment method.</Alert>
        )}
      </CardContent>
    </Card>
  );
};

PlanCard.propTypes = {
  plan: PropTypes.object,
  subscription: PropTypes.object,
  loading: PropTypes.bool,
  organizationId: PropTypes.string.isRequired,
  onUpgrade: PropTypes.func.isRequired,
};

/* =====================================================
   Billing Page Component
===================================================== */
export default function Billing({ organizationId, compact = false }) {
  const theme = useTheme();
  const navigate = useNavigate();
  const { showSnackbar, showSuccess, showError } = useSnackbar();

  const [loading, setLoading] = useState(true);
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [error, setError] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [billingInfo, setBillingInfo] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  /* ===============================================
     Lazy imports moved inside component
  =============================================== */
  const BillingHistory = React.lazy(() => import('../components/billing/BillingHistory'));
  const PaymentMethods = React.lazy(() => import('../components/billing/PaymentMethods'));
  const PlanComparison = React.lazy(() => import('../components/billing/PlanComparison'));

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [orgResponse, billingResponse] = await Promise.all([
        organizationApi.getOrganization(organizationId),
        billingApi.getBillingInfo(organizationId),
      ]);

      if (orgResponse.success) setOrganization(orgResponse.data);
      else throw new Error(orgResponse.message || 'Failed to load organization');

      if (billingResponse.success) setBillingInfo(billingResponse.data);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to load billing info';
      setError(errorMsg);
      showError(errorMsg);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [organizationId, showError]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    showSnackbar('Refreshing billing data...', 'info');
  };

  const handleUpgrade = useCallback(async (priceId) => {
    setUpgradeLoading(true);
    try {
      const response = await billingApi.createCheckoutSession({
        organizationId,
        priceId,
        successUrl: `${window.location.origin}/organizations/${organizationId}/billing?success=true&refresh=${Date.now()}`,
        cancelUrl: `${window.location.origin}/organizations/${organizationId}/billing?canceled=true`,
      });
      if (response.success) window.location.href = response.data.url;
      else throw new Error(response.message || 'Failed to create checkout session');
    } catch (err) {
      showError(err.message || 'Checkout failed');
      console.error(err);
    } finally {
      setUpgradeLoading(false);
    }
  }, [organizationId, showError]);

  if (loading && !organization) return <ComponentLoader />;
  if (error && !organization) return (
    <Container maxWidth="lg">
      <Alert severity="error" sx={{ mt: 3 }} action={<Button onClick={loadData}>Retry</Button>}>
        {error}
      </Alert>
    </Container>
  );

  return (
    <Container maxWidth="xl" sx={{ py: compact ? 2 : 4 }}>
      <Breadcrumbs sx={{ mb: 3 }}>
        <MuiLink component={RouterLink} to="/organizations">Organizations</MuiLink>
        <MuiLink component={RouterLink} to={`/organizations/${organizationId}`}>{organization?.name || 'Organization'}</MuiLink>
        <Typography color="text.primary">Billing</Typography>
      </Breadcrumbs>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: compact ? 2 : 4, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Tooltip title="Back">
            <IconButton onClick={() => navigate(`/organizations/${organizationId}`)}><ArrowBack /></IconButton>
          </Tooltip>
          <Typography variant={compact ? 'h5' : 'h4'} color="primary">Billing & Subscription</Typography>
        </Box>
        <Tooltip title="Refresh">
          <IconButton onClick={handleRefresh}><Refresh /></IconButton>
        </Tooltip>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} lg={8}>
          <PlanCard
            plan={billingInfo?.plan}
            subscription={billingInfo?.subscription}
            loading={upgradeLoading || loading}
            organizationId={organizationId}
            onUpgrade={handleUpgrade}
          />

          <Card elevation={1} sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6"><Receipt /> Billing History</Typography>
              <Suspense fallback={<ComponentLoader />}>
                <BillingHistory organizationId={organizationId} />
              </Suspense>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Grid container spacing={3} direction="column">
            <Grid item>
              <Card elevation={1}>
                <CardContent>
                  <Typography variant="h6"><CreditCard /> Payment Methods</Typography>
                  <Suspense fallback={<ComponentLoader />}>
                    <PaymentMethods organizationId={organizationId} />
                  </Suspense>
                </CardContent>
              </Card>
            </Grid>

            {!compact && (
              <Grid item>
                <Card elevation={1}>
                  <CardContent>
                    <Typography variant="h6">Plan Comparison</Typography>
                    <Suspense fallback={<ComponentLoader />}>
                      <PlanComparison organizationId={organizationId} currentPlan={billingInfo?.plan?.id} />
                    </Suspense>
                  </CardContent>
                </Card>
              </Grid>
            )}
          </Grid>
        </Grid>
      </Grid>
    </Container>
  );
}

Billing.propTypes = {
  organizationId: PropTypes.string.isRequired,
  compact: PropTypes.bool,
};

Billing.defaultProps = {
  compact: false,
};
