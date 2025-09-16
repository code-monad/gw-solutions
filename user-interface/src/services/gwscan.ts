// To query assets and get metadata form gwscan

const GWSCAN_GRAPHQL_ENDPOINT = 'https://api.v1.gwscan.com/graphql';

export interface GwscanNFTMetadata {
  name?: string;
  description?: string;
  image?: string;
  external_url?: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
}

export interface GwscanContractInfo {
  name: string;
  symbol: string;
  icon?: string;
  holders_count: number;
  minted_count: number;
}

export interface GwscanNFTHolder {
  address_hash: string;
  token_instance: {
    metadata: GwscanNFTMetadata;
  };
  account: {
    eth_address: string;
    id: string;
    bit_alias?: string;
  };
}

export interface GwscanResponse {
  data: {
    erc721_udts: {
      entries: GwscanContractInfo[];
    };
    holders: {
      entries: GwscanNFTHolder[];
    };
  };
}

export async function fetchNFTFromGwscan(
  contractAddress: string,
  tokenId: string
): Promise<{ metadata: GwscanNFTMetadata | null; contractInfo: GwscanContractInfo | null }> {
  try {
    const query = `
      query ($address: HashAddress, $token_id: String) {
        erc721_udts(input: { contract_address: $address, limit: 1 }) {
          entries {
            name
            symbol
            icon
            holders_count
            minted_count
          }
        }

        holders: erc721_inventory(input: { contract_address: $address, token_id: $token_id }) {
          entries {
            address_hash
            token_instance {
              metadata
            }
            account {
              eth_address
              id
              bit_alias
            }
          }
        }
      }
    `;

    const variables = {
      address: contractAddress,
      token_id: tokenId
    };

    const response = await fetch(GWSCAN_GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Referer': 'https://v1.gwscan.com/',
        'Origin': 'https://v1.gwscan.com'
      },
      body: JSON.stringify({
        query,
        variables
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: GwscanResponse = await response.json();

    const contractInfo = data.data.erc721_udts.entries[0] || null;
    const holderEntry = data.data.holders.entries[0];
    const metadata = holderEntry?.token_instance?.metadata || null;

    return {
      metadata,
      contractInfo
    };
  } catch (error) {
    console.error('Error fetching NFT from Gwscan:', error);
    return {
      metadata: null,
      contractInfo: null
    };
  }
}

export async function fetchUserNFTsFromGwscan(
  userAddress: string,
  contractAddress?: string
): Promise<Array<{
  contract_address: string;
  token_id: string;
  metadata: GwscanNFTMetadata;
  contract_info: GwscanContractInfo;
}>> {
  try {
    const query = `
      query ($address: HashAddress!, $before: String, $after: String, $limit: Int) {
        inventory: user_erc721_assets(input: {
          user_address: $address,
          before: $before,
          after: $after,
          limit: $limit
        }) {
          entries {
            token_id
            token_contract_address_hash
            udt {
              id
              name
              icon
            }
            token_instance {
              metadata
            }
          }
          metadata {
            total_count
            before
            after
          }
        }
      }
    `;

    const variables = {
      address: userAddress,
      before: null,
      after: null,
      limit: 50
    };

    const response = await fetch(GWSCAN_GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Referer': 'https://v1.gwscan.com/',
        'Origin': 'https://v1.gwscan.com'
      },
      body: JSON.stringify({
        query,
        variables
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.errors) {
      console.error('GraphQL errors:', data.errors);
      return [];
    }

    const inventoryEntries = data.data?.inventory?.entries || [];

    // Apply client-side filtering by contract address if specified
    const filteredEntries = contractAddress
      ? inventoryEntries.filter((entry: any) =>
          entry.token_contract_address_hash?.toLowerCase() === contractAddress.toLowerCase()
        )
      : inventoryEntries;

    return filteredEntries.map((entry: any) => ({
      contract_address: entry.token_contract_address_hash,
      token_id: entry.token_id,
      metadata: entry.token_instance?.metadata || {},
      contract_info: {
        name: entry.udt?.name || 'Unknown',
        symbol: entry.udt?.id || 'UNK',
        icon: entry.udt?.icon,
        holders_count: 0,
        minted_count: 0
      }
    }));
  } catch (error) {
    console.error('Error fetching user NFTs from Gwscan:', error);
    return [];
  }
}