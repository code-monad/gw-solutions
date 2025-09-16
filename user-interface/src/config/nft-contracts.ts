// NFT Contract Whitelist Configuration
// Add contract addresses here to filter which NFTs are displayed

export interface NFTContractConfig {
  address: string;
  name: string;
  symbol: string;
  description?: string;
  enabled: boolean;
}

// Default whitelisted NFT contracts
export const DEFAULT_NFT_CONTRACTS: NFTContractConfig[] = [
  {
    address: "0xabd318eec719a1b38d4eafda0b7465ab16eb1641",
    name: "Nervape",
    symbol: "NERVAPE",
    description: "Nervape NFT Collection example",
    enabled: true,
  },
  {
    address: "0x0db80faf96aa985edb70cbd1aa63872cc02d2c32",
    name: "Tanuki",
    symbol: "Tanuki",
    description: "Tanuki",
    enabled: false, // Disabled by default
  }
];

// Configuration settings
export const NFT_FILTER_CONFIG = {
  // If true, only show NFTs from whitelisted contracts
  // If false, show all NFTs but prioritize whitelisted ones
  STRICT_FILTER: process.env.REACT_APP_NFT_STRICT_FILTER === 'true',

  // If true, allow users to add custom contracts via UI
  ALLOW_CUSTOM_CONTRACTS: process.env.REACT_APP_ALLOW_CUSTOM_CONTRACTS !== 'false',

  // Maximum number of custom contracts users can add
  MAX_CUSTOM_CONTRACTS: parseInt(process.env.REACT_APP_MAX_CUSTOM_CONTRACTS || '20'),
};

// Helper functions
export const isContractWhitelisted = (contractAddress: string, whitelist: NFTContractConfig[]): boolean => {
  return whitelist.some(contract =>
    contract.enabled &&
    contract.address.toLowerCase() === contractAddress.toLowerCase()
  );
};

export const getWhitelistedContracts = (contracts: NFTContractConfig[]): NFTContractConfig[] => {
  return contracts.filter(contract => contract.enabled);
};

export const addCustomContract = (
  contracts: NFTContractConfig[],
  newContract: Omit<NFTContractConfig, 'enabled'>
): NFTContractConfig[] => {
  const customContract: NFTContractConfig = {
    ...newContract,
    enabled: true,
  };

  // Check if contract already exists
  const exists = contracts.some(c =>
    c.address.toLowerCase() === newContract.address.toLowerCase()
  );

  if (exists) {
    return contracts;
  }

  return [...contracts, customContract];
};