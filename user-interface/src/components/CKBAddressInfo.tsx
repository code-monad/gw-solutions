import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  IconButton,
  CircularProgress,
  Alert,
  Button,
  Tooltip,
  Tabs,
  Tab,
  Snackbar
} from '@mui/material';
import {
  ContentCopy as ContentCopyIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useCKBAddress } from '../hooks/useCKBAddress';

interface CKBAddressInfoProps {
  ethAddress: string | null;
  isVisible?: boolean;
}

const CKBAddressInfo: React.FC<CKBAddressInfoProps> = ({
  ethAddress,
  isVisible = true
}) => {
  const [selectedTab, setSelectedTab] = useState<'inventory' | 'godwoken'>('inventory');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const {
    omniLockAddress,
    omniLockBalance,
    godwokenAddress,
    godwokenBalance,
    isLoading,
    error,
    updateGodwokenBalance,
    updateOmniLockBalance,
  } = useCKBAddress(ethAddress);

  const handleTabChange = (event: React.SyntheticEvent, newValue: 'inventory' | 'godwoken') => {
    setSelectedTab(newValue);
  };

  const formatAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  };

  const formatBalance = (balance: string) => {
    const balanceArr = balance.split('.');
    return {
      whole: balanceArr[0],
      decimal: balanceArr[1] ? `.${balanceArr[1]}` : ''
    };
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setSnackbarOpen(true);
    }).catch(err => {
      console.error('Failed to copy:', err);
    });
  };

  const handleSnackbarClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') {
      return;
    }
    setSnackbarOpen(false);
  };

  const handleRefresh = async () => {
    await Promise.all([
      updateGodwokenBalance(),
      updateOmniLockBalance(),
    ]);
  };

  if (!isVisible || !ethAddress) {
    return null;
  }

  const currentAddress = selectedTab === 'inventory' ? omniLockAddress : godwokenAddress;
  const currentBalance = selectedTab === 'inventory' ? omniLockBalance : godwokenBalance;
  const formattedBalance = formatBalance(currentBalance);

  return (
    <Card sx={{ border: '1px solid #e0e0e0', mt: 2 }}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" component="h3" sx={{ fontWeight: 'bold' }}>
            CKB ADDRESSES
          </Typography>
          <Box display="flex" gap={1}>
            <Tooltip title="Refresh balances">
              <IconButton
                onClick={handleRefresh}
                disabled={isLoading}
                size="small"
              >
                {isLoading ? <CircularProgress size={20} /> : <RefreshIcon />}
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              size="small"
              disabled={!currentAddress}
              sx={{
                backgroundColor: '#1976d2',
                '&:hover': { backgroundColor: '#1565c0' },
                textTransform: 'none'
              }}
            >
              Transfer CKB
            </Button>
          </Box>
        </Box>

        {isLoading && (
          <Box display="flex" alignItems="center" gap={1} mb={2}>
            <CircularProgress size={20} />
            <Typography variant="body2">Generating CKB addresses...</Typography>
          </Box>
        )}

        {error && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {!isLoading && !error && (
          <Box>
            {/* Address Tabs */}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
              <Tabs
                value={selectedTab}
                onChange={handleTabChange}
                sx={{
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontWeight: 'bold',
                    minHeight: 40
                  }
                }}
              >
                <Tab
                  label="Inventory"
                  value="inventory"
                  sx={{ color: selectedTab === 'inventory' ? '#1976d2' : '#666' }}
                />
                <Tab
                  label={
                    <Box display="flex" alignItems="center" gap={1}>
                      <span>Godwoken</span>
                      <Chip label="retiring" size="small" color="warning" sx={{ height: 18, fontSize: '10px' }} />
                    </Box>
                  }
                  value="godwoken"
                  sx={{ color: selectedTab === 'godwoken' ? '#1976d2' : '#666' }}
                />
              </Tabs>
            </Box>

            {/* Address Content */}
            <Box sx={{
              border: '1px solid #e0e0e0',
              borderRadius: '8px',
              p: 2,
              backgroundColor: '#fafafa'
            }}>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                {/* Left side - Address with copy */}
                <Box
                  display="flex"
                  alignItems="center"
                  gap={1}
                  sx={{
                    cursor: 'pointer',
                    '&:hover': { backgroundColor: 'rgba(0,0,0,0.04)' },
                    padding: '8px',
                    borderRadius: '4px',
                    transition: 'background-color 0.2s'
                  }}
                  onClick={() => copyToClipboard(currentAddress)}
                >
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      backgroundColor: '#ff6b35',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: 'white'
                    }}
                  >
                    N
                  </Box>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                    {formatAddress(currentAddress)}
                  </Typography>
                  <ContentCopyIcon sx={{ fontSize: 16, color: '#666' }} />
                </Box>

                {/* Divider */}
                <Box sx={{ width: '1px', height: '40px', backgroundColor: '#e0e0e0', mx: 2 }} />

                {/* Right side - Balance */}
                <Box textAlign="right">
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px' }}>
                    CKB BALANCE
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold', fontSize: '16px' }}>
                    {formattedBalance.whole}
                    <Typography component="span" sx={{ color: '#666', fontSize: '14px' }}>
                      {formattedBalance.decimal}
                    </Typography>
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2, fontSize: '11px' }}>
              💡 CKB addresses are generated from your Ethereum address for cross-chain compatibility.
            </Typography>
          </Box>
        )}

        {/* Copy Success Notification */}
        <Snackbar
          open={snackbarOpen}
          autoHideDuration={2000}
          onClose={handleSnackbarClose}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert
            onClose={handleSnackbarClose}
            severity="success"
            variant="filled"
            sx={{ width: '100%' }}
          >
            Address copied to clipboard!
          </Alert>
        </Snackbar>
      </CardContent>
    </Card>
  );
};

export default CKBAddressInfo;