import { ethers } from 'ethers';

export const ERC721_ABI = [
  "function balanceOf(address owner) external view returns (uint256 balance)",
  "function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256 tokenId)",
  "function tokenURI(uint256 tokenId) external view returns (string memory)",
  "function name() external view returns (string memory)",
  "function symbol() external view returns (string memory)",
  "function ownerOf(uint256 tokenId) external view returns (address owner)",
  "function supportsInterface(bytes4 interfaceId) external view returns (bool)"
];

export const ERC721_INTERFACE_ID = '0x80ac58cd';

export interface NFTMetadata {
  name?: string;
  description?: string;
  image?: string;
  external_url?: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
}

export interface NFT {
  tokenId: string;
  contractAddress: string;
  contractName: string;
  contractSymbol: string;
  tokenURI: string;
  metadata?: NFTMetadata;
  imageUrl?: string;
}

export class ERC721Contract {
  private contract: ethers.Contract;
  private provider: ethers.BrowserProvider;

  constructor(contractAddress: string, provider: ethers.BrowserProvider) {
    this.provider = provider;
    this.contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);
  }

  async isERC721(): Promise<boolean> {
    try {
      return await this.contract.supportsInterface(ERC721_INTERFACE_ID);
    } catch {
      return false;
    }
  }

  async getBalance(owner: string): Promise<number> {
    try {
      const balance = await this.contract.balanceOf(owner);
      return parseInt(balance.toString());
    } catch {
      return 0;
    }
  }

  async getTokenByIndex(owner: string, index: number): Promise<string> {
    const tokenId = await this.contract.tokenOfOwnerByIndex(owner, index);
    return tokenId.toString();
  }

  async getTokenURI(tokenId: string): Promise<string> {
    try {
      return await this.contract.tokenURI(tokenId);
    } catch {
      return '';
    }
  }

  async getContractInfo(): Promise<{ name: string; symbol: string }> {
    try {
      const [name, symbol] = await Promise.all([
        this.contract.name(),
        this.contract.symbol()
      ]);
      return { name, symbol };
    } catch {
      return { name: 'Unknown', symbol: 'UNK' };
    }
  }
}

export async function fetchNFTMetadata(tokenURI: string): Promise<NFTMetadata | null> {
  try {
    if (!tokenURI) return null;

    // Handle IPFS URLs
    let url = tokenURI;
    if (tokenURI.startsWith('ipfs://')) {
      url = tokenURI.replace('ipfs://', 'https://ipfs.io/ipfs/');
    }

    const response = await fetch(url);
    if (!response.ok) return null;

    const metadata = await response.json();
    return metadata;
  } catch {
    return null;
  }
}