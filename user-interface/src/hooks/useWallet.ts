import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

interface WalletState {
  account: string | null;
  isConnected: boolean;
  chainId: string | null;
  balance: string | null;
  isLoading: boolean;
  error: string | null;
}

export const useWallet = () => {
  const [walletState, setWalletState] = useState<WalletState>({
    account: null,
    isConnected: false,
    chainId: null,
    balance: null,
    isLoading: false,
    error: null,
  });

  // Development mode: pretend to be another address
  const devMode = process.env.REACT_APP_DEV_MODE === 'true';
  const pretendAddress = process.env.REACT_APP_DEV_PRETEND_ADDRESS;

  const updateBalance = useCallback(async (account: string) => {
    try {
      if (window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const balance = await provider.getBalance(account);
        const balanceInEth = ethers.formatEther(balance);
        setWalletState(prev => ({ ...prev, balance: balanceInEth }));
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
    }
  }, []);

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setWalletState(prev => ({
        ...prev,
        error: 'MetaMask is not installed. Please install MetaMask and try again.'
      }));
      return;
    }

    setWalletState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      const chainId = await window.ethereum.request({
        method: 'eth_chainId',
      });

      if (accounts.length > 0) {
        const account = accounts[0];
        setWalletState(prev => ({
          ...prev,
          account,
          isConnected: true,
          chainId,
          isLoading: false,
        }));

        await updateBalance(account);
      }
    } catch (error: any) {
      setWalletState(prev => ({
        ...prev,
        isLoading: false,
        error: error.message || 'Failed to connect wallet',
      }));
    }
  }, [updateBalance]);

  const disconnectWallet = useCallback(async () => {
    try {
      // Clear local state
      setWalletState({
        account: null,
        isConnected: false,
        chainId: null,
        balance: null,
        isLoading: false,
        error: null,
      });

      // Request MetaMask to revoke permissions (if supported)
      if (window.ethereum?.request) {
        try {
          await window.ethereum.request({
            method: 'wallet_revokePermissions',
            params: [{ eth_accounts: {} }],
          });
        } catch (revokeError) {
          // Fallback: request empty accounts to effectively disconnect
          try {
            await window.ethereum.request({
              method: 'wallet_requestPermissions',
              params: [{ eth_accounts: {} }],
            });
          } catch (fallbackError) {
            console.log('MetaMask disconnect methods not available, cleared local state only');
          }
        }
      }
    } catch (error) {
      console.error('Error during disconnect:', error);
    }
  }, []);

  useEffect(() => {
    const checkConnection = async () => {
      if (window.ethereum) {
        try {
          const accounts = await window.ethereum.request({
            method: 'eth_accounts',
          });

          if (accounts.length > 0) {
            const chainId = await window.ethereum.request({
              method: 'eth_chainId',
            });

            const account = accounts[0];
            setWalletState(prev => ({
              ...prev,
              account,
              isConnected: true,
              chainId,
            }));

            await updateBalance(account);
          }
        } catch (error) {
          console.error('Failed to check wallet connection:', error);
        }
      }
    };

    checkConnection();
  }, [updateBalance]);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnectWallet();
      } else {
        setWalletState(prev => ({ ...prev, account: accounts[0] }));
        updateBalance(accounts[0]);
      }
    };

    const handleChainChanged = (chainId: string) => {
      setWalletState(prev => ({ ...prev, chainId }));
      if (walletState.account) {
        updateBalance(walletState.account);
      }
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      window.ethereum?.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener('chainChanged', handleChainChanged);
    };
  }, [walletState.account, updateBalance, disconnectWallet]);

  const getProvider = useCallback((): ethers.BrowserProvider | null => {
    if (!window.ethereum) return null;
    return new ethers.BrowserProvider(window.ethereum);
  }, []);

  // Override account with pretend address if in dev mode
  const effectiveAccount = devMode && pretendAddress ? pretendAddress : walletState.account;

  return {
    ...walletState,
    account: effectiveAccount,
    connectWallet,
    disconnectWallet,
    provider: getProvider(),
    isDevelopmentMode: devMode,
    pretendAddress: devMode ? pretendAddress : null,
  };
};