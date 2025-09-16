import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Button,
  Paper,
  Popper,
  ClickAwayListener,
  IconButton,
  Tooltip,
  Chip,
  Divider,
  Snackbar,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  AccountBalanceWallet as WalletIcon,
  ContentCopy as CopyIcon,
  Logout as LogoutIcon,
  ExpandMore as ExpandMoreIcon
} from '@mui/icons-material';
import { useWallet } from '../hooks/useWallet';
import { useCKBAddress } from '../hooks/useCKBAddress';

const Header: React.FC = () => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [copiedText, setCopiedText] = useState('');
  const [ckbLoaded, setCkbLoaded] = useState(false);

  const {
    account,
    isConnected,
    chainId,
    balance,
    isLoading,
    error,
    connectWallet,
    disconnectWallet,
    isDevelopmentMode,
    pretendAddress,
  } = useWallet();

  // Only load CKB addresses when needed (lazy loading)
  const {
    omniLockAddress,
    omniLockBalance,
    godwokenAddress,
    godwokenBalance,
    isLoading: ckbLoading,
  } = useCKBAddress(ckbLoaded && isConnected ? account : null);

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getNetworkName = (chainId: string) => {
    const networks: { [key: string]: string } = {
      '0x1': 'Ethereum Mainnet',
      '0x5': 'Goerli Testnet',
      '0x11155111': 'Sepolia Testnet',
      '0x89': 'Polygon Mainnet',
      '0x13881': 'Polygon Mumbai',
      '0x116ea': 'Godwoken Mainnet',
    };
    return networks[chainId] || `Chain ID: ${chainId}`;
  };

  const copyToClipboard = (text: string, label: string = 'Address') => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedText(label);
      setSnackbarOpen(true);
    }).catch(err => {
      console.error('Failed to copy:', err);
      setCopiedText('Failed to copy');
      setSnackbarOpen(true);
    });
  };

  const handleSnackbarClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') {
      return;
    }
    setSnackbarOpen(false);
  };

  const handleWalletClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!isConnected) {
      connectWallet();
    } else {
      setAnchorEl(event.currentTarget);
      setOpen((prev) => !prev);
      // Lazy load CKB addresses only when user clicks to open dropdown
      if (!ckbLoaded) {
        setCkbLoaded(true);
      }
    }
  };

  const handleClose = () => {
    setOpen(false);
    setAnchorEl(null);
  };

  const handleMouseEnter = (event: React.MouseEvent<HTMLElement>) => {
    if (isConnected) {
      setAnchorEl(event.currentTarget);
      setOpen(true);
      // Lazy load CKB addresses only when user hovers/opens dropdown
      if (!ckbLoaded) {
        setCkbLoaded(true);
      }
    }
  };

  const handleMouseLeave = () => {
    // Delay closing to allow mouse to move to dropdown
    setTimeout(() => {
      if (!anchorEl?.matches(':hover') && !document.querySelector('[data-popper-placement]')?.matches(':hover')) {
        setOpen(false);
        setAnchorEl(null);
      }
    }, 100);
  };

  return (
    <AppBar position="static" sx={{ backgroundColor: '#fff', color: '#333', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        <Typography variant="h6" component="div" sx={{ color: '#333', fontWeight: 'bold' }}>
          Godwoken DApp
        </Typography>

        <Box>
          {!isConnected ? (
            <Button
              variant="contained"
              startIcon={<WalletIcon />}
              onClick={handleWalletClick}
              disabled={isLoading}
              sx={{
                backgroundColor: '#1976d2',
                '&:hover': { backgroundColor: '#1565c0' },
                textTransform: 'none',
                borderRadius: '8px'
              }}
            >
              {isLoading ? 'Connecting...' : 'Connect Wallet'}
            </Button>
          ) : (
            <ClickAwayListener onClickAway={handleClose}>
              <Box>
                <Button
                  variant="outlined"
                  endIcon={<ExpandMoreIcon sx={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />}
                  onClick={handleWalletClick}
                  onMouseEnter={handleMouseEnter}
                  onMouseLeave={handleMouseLeave}
                  sx={{
                    borderColor: '#1976d2',
                    color: '#1976d2',
                    textTransform: 'none',
                    borderRadius: '8px',
                    '&:hover': {
                      backgroundColor: 'rgba(25, 118, 210, 0.04)',
                      borderColor: '#1976d2'
                    }
                  }}
                >
                  <WalletIcon sx={{ mr: 1, fontSize: 18 }} />
                  {formatAddress(account!)}
                </Button>

                <Popper
                  open={open}
                  anchorEl={anchorEl}
                  placement="bottom-end"
                  sx={{ zIndex: 1300 }}
                  onMouseEnter={() => setOpen(true)}
                  onMouseLeave={handleMouseLeave}
                >
                  <Paper
                    elevation={8}
                    sx={{
                      mt: 1,
                      minWidth: 320,
                      borderRadius: '12px',
                      border: '1px solid #e0e0e0'
                    }}
                  >
                    <Box sx={{ p: 2 }}>
                      {/* Wallet Info */}
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
                          Wallet Connected
                        </Typography>

                        <Box
                          sx={{
                            backgroundColor: '#f5f5f5',
                            borderRadius: '8px',
                            p: 1.5,
                            cursor: 'pointer',
                            '&:hover': { backgroundColor: '#eeeeee' }
                          }}
                          onClick={() => copyToClipboard(account!, 'Wallet address')}
                        >
                          <Box display="flex" alignItems="center" justifyContent="space-between">
                            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                              {formatAddress(account!)}
                            </Typography>
                            <CopyIcon sx={{ fontSize: 16, color: '#666' }} />
                          </Box>
                        </Box>

                        {isDevelopmentMode && pretendAddress && (
                          <Typography variant="caption" sx={{ color: '#ff9800', display: 'block', mt: 1 }}>
                            🧑‍💻 Development Mode
                          </Typography>
                        )}

                        <Typography variant="body2" sx={{ mt: 1, color: '#666' }}>
                          <strong>Network:</strong> {getNetworkName(chainId!)}
                        </Typography>

                        {balance && (
                          <Typography variant="body2" sx={{ color: '#666' }}>
                            <strong>Balance:</strong> {parseFloat(balance).toFixed(4)} CKB
                          </Typography>
                        )}
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      {/* CKB Addresses */}
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
                          CKB Addresses
                        </Typography>

                        {/* Inventory Address */}
                        <Box sx={{ mb: 1.5 }}>
                          <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                            <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                              Inventory
                            </Typography>
                            <Chip label="Primary" size="small" color="primary" sx={{ height: 16, fontSize: '10px' }} />
                          </Box>
                          {!ckbLoaded ? (
                            <Typography variant="caption" sx={{ color: '#999' }}>
                              Click to load addresses...
                            </Typography>
                          ) : ckbLoading ? (
                            <Box display="flex" alignItems="center" gap={1}>
                              <CircularProgress size={12} />
                              <Typography variant="caption" sx={{ color: '#999' }}>
                                Loading...
                              </Typography>
                            </Box>
                          ) : omniLockAddress ? (
                            <Box
                              sx={{
                                backgroundColor: '#f5f5f5',
                                borderRadius: '6px',
                                p: 1,
                                cursor: 'pointer',
                                '&:hover': { backgroundColor: '#eeeeee' }
                              }}
                              onClick={() => copyToClipboard(omniLockAddress, 'Inventory address')}
                            >
                              <Box display="flex" alignItems="center" justifyContent="space-between">
                                <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                                  {formatAddress(omniLockAddress)}
                                </Typography>
                                <CopyIcon sx={{ fontSize: 12, color: '#666' }} />
                              </Box>
                              <Typography variant="caption" sx={{ color: '#666', display: 'block' }}>
                                {omniLockBalance} CKB
                              </Typography>
                            </Box>
                          ) : (
                            <Typography variant="caption" sx={{ color: '#999' }}>
                              Address not available
                            </Typography>
                          )}
                        </Box>

                        {/* Godwoken Address */}
                        <Box>
                          <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                            <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                              Godwoken
                            </Typography>
                            <Chip label="retiring" size="small" color="warning" sx={{ height: 16, fontSize: '10px' }} />
                          </Box>
                          {!ckbLoaded ? (
                            <Typography variant="caption" sx={{ color: '#999' }}>
                              Click to load addresses...
                            </Typography>
                          ) : ckbLoading ? (
                            <Box display="flex" alignItems="center" gap={1}>
                              <CircularProgress size={12} />
                              <Typography variant="caption" sx={{ color: '#999' }}>
                                Loading...
                              </Typography>
                            </Box>
                          ) : godwokenAddress ? (
                            <Box
                              sx={{
                                backgroundColor: '#f5f5f5',
                                borderRadius: '6px',
                                p: 1,
                                cursor: 'pointer',
                                '&:hover': { backgroundColor: '#eeeeee' }
                              }}
                              onClick={() => copyToClipboard(godwokenAddress, 'Godwoken address')}
                            >
                              <Box display="flex" alignItems="center" justifyContent="space-between">
                                <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                                  {formatAddress(godwokenAddress)}
                                </Typography>
                                <CopyIcon sx={{ fontSize: 12, color: '#666' }} />
                              </Box>
                              <Typography variant="caption" sx={{ color: '#666', display: 'block' }}>
                                {godwokenBalance} CKB
                              </Typography>
                            </Box>
                          ) : (
                            <Typography variant="caption" sx={{ color: '#999' }}>
                              Address not available
                            </Typography>
                          )}
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      {/* Disconnect Button */}
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<LogoutIcon />}
                        onClick={() => {
                          disconnectWallet();
                          handleClose();
                        }}
                        sx={{
                          color: '#d32f2f',
                          borderColor: '#d32f2f',
                          textTransform: 'none',
                          '&:hover': {
                            backgroundColor: 'rgba(211, 47, 47, 0.04)',
                            borderColor: '#d32f2f'
                          }
                        }}
                      >
                        Disconnect Wallet
                      </Button>

                      <Typography variant="caption" sx={{ color: '#999', display: 'block', mt: 1, textAlign: 'center' }}>
                        Note: To fully disconnect, disconnect in MetaMask settings
                      </Typography>
                    </Box>
                  </Paper>
                </Popper>
              </Box>
            </ClickAwayListener>
          )}
        </Box>
      </Toolbar>

      {error && (
        <Box sx={{ backgroundColor: '#ffebee', px: 2, py: 1 }}>
          <Typography variant="body2" sx={{ color: '#d32f2f' }}>
            {error}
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
          {copiedText} copied to clipboard!
        </Alert>
      </Snackbar>
    </AppBar>
  );
};

export default Header;