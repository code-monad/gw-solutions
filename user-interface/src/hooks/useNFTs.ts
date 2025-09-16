import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { ERC721Contract, NFT } from '../contracts/erc721';
import { fetchUserNFTsFromGwscan, fetchNFTFromGwscan } from '../services/gwscan';

interface UseNFTsState {
  nfts: NFT[];
  loading: boolean;
  error: string | null;
}

// Common ERC721 contract addresses on Godwoken (you can expand this list)
const KNOWN_NFT_CONTRACTS = [
  // Add known NFT contract addresses here
  `0xabd318eec719a1b38d4eafda0b7465ab16eb1641`,
];

export const useNFTs = (account: string | null, provider: ethers.BrowserProvider | null) => {
  const [state, setState] = useState<UseNFTsState>({
    nfts: [],
    loading: false,
    error: null,
  });


  const fetchAllNFTs = useCallback(async () => {
    if (!account) {
      setState({ nfts: [], loading: false, error: null });
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Use Gwscan API to fetch all NFTs for the user
      const gwscanNFTs = await fetchUserNFTsFromGwscan(account);

      const allNFTs: NFT[] = gwscanNFTs.map(gwNFT => {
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
          tokenURI: '', // Not provided by Gwscan, but we have metadata directly
          metadata: gwNFT.metadata,
          imageUrl: typeof imageUrl === 'string' ? imageUrl : undefined
        };
      });

      setState({
        nfts: allNFTs,
        loading: false,
        error: allNFTs.length === 0 ? 'No NFTs found for this address.' : null,
      });
    } catch (error) {
      setState({
        nfts: [],
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch NFTs',
      });
    }
  }, [account]);

  const fetchNFTsFromAddress = useCallback(async (contractAddress: string) => {
    if (!account) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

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
  }, [account]);

  useEffect(() => {
    fetchAllNFTs();
  }, [fetchAllNFTs]);

  return {
    ...state,
    refetch: fetchAllNFTs,
    fetchFromAddress: fetchNFTsFromAddress,
  };
};