import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { ERC721Contract, NFT } from '../contracts/erc721';
import { fetchUserNFTsFromGwscan, fetchNFTFromGwscan } from '../services/gwscan';
import { useNFTContractConfig } from './useNFTContractConfig';

interface UseNFTsState {
  nfts: NFT[];
  loading: boolean;
  error: string | null;
}

export const useNFTs = (
  account: string | null,
  provider: ethers.BrowserProvider | null,
  enableAutoFetch: boolean = true
) => {
  const [state, setState] = useState<UseNFTsState>({
    nfts: [],
    loading: false,
    error: null,
  });

  const { shouldShowContract, config, contracts, whitelistedContracts } = useNFTContractConfig();

  // Create a stable dependency that only changes when enabled contracts change
  const enabledContractsKey = React.useMemo(() => {
    return whitelistedContracts
      .map(c => c.address.toLowerCase())
      .sort()
      .join(',');
  }, [whitelistedContracts]);

  const fetchAllNFTs = useCallback(async () => {
    if (!account) {
      setState({ nfts: [], loading: false, error: null });
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Use setTimeout to make this non-blocking
      setTimeout(async () => {
        try {
          let allNFTs: NFT[] = [];

          if (config.STRICT_FILTER && whitelistedContracts.length === 0) {
            // No enabled contracts in strict mode = no NFTs
            setState({
              nfts: [],
              loading: false,
              error: 'No contracts enabled. Enable contracts in Contract Settings to view NFTs.',
            });
            return;
          }

          if (config.STRICT_FILTER) {
            // Strict mode: Only fetch from enabled contracts
            for (const contract of whitelistedContracts) {
              try {
                const contractNFTs = await fetchUserNFTsFromGwscan(account, contract.address);
                const processedNFTs = contractNFTs.map(gwNFT => {
                  // Handle image URL
                  let imageUrl = gwNFT.metadata?.image;
                  if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('ipfs://')) {
                    imageUrl = imageUrl.replace('ipfs://', 'https://ipfs.io/ipfs/');
                  }

                  return {
                    tokenId: gwNFT.token_id,
                    contractAddress: gwNFT.contract_address,
                    contractName: gwNFT.contract_info.name,
                    contractSymbol: gwNFT.contract_info.symbol,
                    tokenURI: '',
                    metadata: gwNFT.metadata,
                    imageUrl: typeof imageUrl === 'string' ? imageUrl : undefined
                  };
                });
                allNFTs = [...allNFTs, ...processedNFTs];
              } catch (error) {
                console.warn(`Failed to fetch NFTs for contract ${contract.address}:`, error);
              }
            }
          } else {
            // Permissive mode: Fetch all NFTs, then filter
            const gwscanNFTs = await fetchUserNFTsFromGwscan(account);
            allNFTs = gwscanNFTs
              .filter(gwNFT => shouldShowContract(gwNFT.contract_address))
              .map(gwNFT => {
                // Handle image URL
                let imageUrl = gwNFT.metadata?.image;
                if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('ipfs://')) {
                  imageUrl = imageUrl.replace('ipfs://', 'https://ipfs.io/ipfs/');
                }

                return {
                  tokenId: gwNFT.token_id,
                  contractAddress: gwNFT.contract_address,
                  contractName: gwNFT.contract_info.name,
                  contractSymbol: gwNFT.contract_info.symbol,
                  tokenURI: '',
                  metadata: gwNFT.metadata,
                  imageUrl: typeof imageUrl === 'string' ? imageUrl : undefined
                };
              });
          }

          setState({
            nfts: allNFTs,
            loading: false,
            error: allNFTs.length === 0
              ? config.STRICT_FILTER
                ? 'No NFTs found from whitelisted contracts.'
                : 'No NFTs found for this address.'
              : null,
          });
        } catch (error) {
          setState({
            nfts: [],
            loading: false,
            error: error instanceof Error ? error.message : 'Failed to fetch NFTs',
          });
        }
      }, 0);
    } catch (error) {
      setState({
        nfts: [],
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch NFTs',
      });
    }
  }, [account, shouldShowContract, config.STRICT_FILTER, enabledContractsKey]);

  const fetchNFTsFromAddress = useCallback(async (contractAddress: string) => {
    if (!account) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Use setTimeout to make this non-blocking
      setTimeout(async () => {
        try {
          // Use Gwscan API to fetch NFTs from specific contract
          const gwscanNFTs = await fetchUserNFTsFromGwscan(account, contractAddress);

          const contractNFTs: NFT[] = gwscanNFTs.map(gwNFT => {
            // Handle image URL
            let imageUrl = gwNFT.metadata?.image;
            if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('ipfs://')) {
              imageUrl = imageUrl.replace('ipfs://', 'https://ipfs.io/ipfs/');
            }

            return {
              tokenId: gwNFT.token_id,
              contractAddress: gwNFT.contract_address,
              contractName: gwNFT.contract_info.name,
              contractSymbol: gwNFT.contract_info.symbol,
              tokenURI: '',
              metadata: gwNFT.metadata,
              imageUrl: typeof imageUrl === 'string' ? imageUrl : undefined
            };
          });

          setState(prev => ({
            nfts: [...prev.nfts.filter(nft => nft.contractAddress !== contractAddress), ...contractNFTs],
            loading: false,
            error: null,
          }));
        } catch (error) {
          setState(prev => ({
            ...prev,
            loading: false,
            error: error instanceof Error ? error.message : 'Failed to fetch NFTs from address',
          }));
        }
      }, 0);
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch NFTs from address',
      }));
    }
  }, [account]);

  // Only auto-fetch if enableAutoFetch is true
  useEffect(() => {
    if (enableAutoFetch) {
      fetchAllNFTs();
    }
  }, [fetchAllNFTs, enableAutoFetch]);

  return {
    ...state,
    refetch: fetchAllNFTs,
    fetchFromAddress: fetchNFTsFromAddress,
  };
};