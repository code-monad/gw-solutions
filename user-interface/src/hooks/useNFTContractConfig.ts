import { useState, useEffect, useCallback } from 'react';
import {
  NFTContractConfig,
  DEFAULT_NFT_CONTRACTS,
  NFT_FILTER_CONFIG,
  isContractWhitelisted,
  getWhitelistedContracts,
  addCustomContract,
} from '../config/nft-contracts';

const STORAGE_KEY = 'nft_contract_config';

export const useNFTContractConfig = () => {
  const [contracts, setContracts] = useState<NFTContractConfig[]>(DEFAULT_NFT_CONTRACTS);
  const [loading, setLoading] = useState(true);

  // Load contracts from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const storedContracts = JSON.parse(stored) as NFTContractConfig[];
        // Merge with defaults, prioritizing stored data
        const mergedContracts = [...DEFAULT_NFT_CONTRACTS];

        storedContracts.forEach(storedContract => {
          const existingIndex = mergedContracts.findIndex(
            c => c.address.toLowerCase() === storedContract.address.toLowerCase()
          );

          if (existingIndex >= 0) {
            // Update existing contract with stored settings
            mergedContracts[existingIndex] = { ...mergedContracts[existingIndex], ...storedContract };
          } else {
            // Add new custom contract
            mergedContracts.push(storedContract);
          }
        });

        setContracts(mergedContracts);
      }
    } catch (error) {
      console.error('Error loading NFT contract config:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Save contracts to localStorage whenever they change
  useEffect(() => {
    if (!loading) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(contracts));
      } catch (error) {
        console.error('Error saving NFT contract config:', error);
      }
    }
  }, [contracts, loading]);

  const updateContract = useCallback((address: string, updates: Partial<NFTContractConfig>) => {
    setContracts(prev =>
      prev.map(contract =>
        contract.address.toLowerCase() === address.toLowerCase()
          ? { ...contract, ...updates }
          : contract
      )
    );
  }, []);

  const toggleContract = useCallback((address: string) => {
    setContracts(prev =>
      prev.map(contract =>
        contract.address.toLowerCase() === address.toLowerCase()
          ? { ...contract, enabled: !contract.enabled }
          : contract
      )
    );
  }, []);

  const addContract = useCallback((newContract: Omit<NFTContractConfig, 'enabled'>) => {
    if (!NFT_FILTER_CONFIG.ALLOW_CUSTOM_CONTRACTS) {
      console.warn('Adding custom contracts is disabled');
      return false;
    }

    const customContracts = contracts.filter(c =>
      !DEFAULT_NFT_CONTRACTS.some(dc => dc.address.toLowerCase() === c.address.toLowerCase())
    );

    if (customContracts.length >= NFT_FILTER_CONFIG.MAX_CUSTOM_CONTRACTS) {
      console.warn('Maximum number of custom contracts reached');
      return false;
    }

    const updatedContracts = addCustomContract(contracts, newContract);
    if (updatedContracts.length > contracts.length) {
      setContracts(updatedContracts);
      return true;
    }

    return false; // Contract already exists
  }, [contracts]);

  const removeContract = useCallback((address: string) => {
    // Only allow removing custom contracts (not defaults)
    const isDefault = DEFAULT_NFT_CONTRACTS.some(
      dc => dc.address.toLowerCase() === address.toLowerCase()
    );

    if (isDefault) {
      console.warn('Cannot remove default contracts');
      return false;
    }

    setContracts(prev =>
      prev.filter(contract =>
        contract.address.toLowerCase() !== address.toLowerCase()
      )
    );
    return true;
  }, []);

  const resetToDefaults = useCallback(() => {
    setContracts(DEFAULT_NFT_CONTRACTS);
  }, []);

  const whitelistedContracts = getWhitelistedContracts(contracts);

  const isWhitelisted = useCallback((contractAddress: string) => {
    return isContractWhitelisted(contractAddress, contracts);
  }, [contracts]);

  const shouldShowContract = useCallback((contractAddress: string) => {
    if (!NFT_FILTER_CONFIG.STRICT_FILTER) {
      return true; // Show all contracts when not in strict mode
    }
    return isWhitelisted(contractAddress);
  }, [isWhitelisted]);

  return {
    contracts,
    whitelistedContracts,
    loading,
    config: NFT_FILTER_CONFIG,
    // Actions
    updateContract,
    toggleContract,
    addContract,
    removeContract,
    resetToDefaults,
    // Utilities
    isWhitelisted,
    shouldShowContract,
  };
};