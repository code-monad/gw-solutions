const API_BASE_URL = process.env.REACT_APP_RECLAIM_API_URL || 'http://localhost:3001/api';

export interface ContractCost {
  id: number;
  contract_address: string;
  contract_name: string;
  contract_symbol: string;
  cost_per_nft_ckb: number;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReclaimRequest {
  id: number;
  user_address: string;
  contract_address: string;
  token_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  cost_ckb: number;
  transaction_hash?: string;
  created_at: string;
  updated_at: string;
}

export interface ReclaimBatch {
  id: number;
  user_address: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  total_cost_ckb: number;
  nft_count: number;
  transaction_hash?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateBatchReclaimRequest {
  user_address: string;
  nft_requests: {
    contract_address: string;
    token_id: string;
  }[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

class ReclaimApiService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const data: ApiResponse<T> = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'API request failed');
    }

    return data.data as T;
  }

  // Contract costs
  async getContractCosts(): Promise<ContractCost[]> {
    return this.request<ContractCost[]>('/contract-costs');
  }

  async getEnabledContractCosts(): Promise<ContractCost[]> {
    return this.request<ContractCost[]>('/contract-costs/enabled');
  }

  async getContractCost(address: string): Promise<ContractCost> {
    return this.request<ContractCost>(`/contract-costs/${address}`);
  }

  async updateContractCost(address: string, updates: { cost_per_nft_ckb?: number; is_enabled?: boolean }): Promise<ContractCost> {
    return this.request<ContractCost>(`/contract-costs/${address}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async calculateCost(contractAddress: string, nftCount: number): Promise<{
    contract_address: string;
    nft_count: number;
    cost_per_nft_ckb: number;
    total_cost_ckb: number;
  }> {
    return this.request(`/contract-costs/${contractAddress}/calculate`, {
      method: 'POST',
      body: JSON.stringify({ nft_count: nftCount }),
    });
  }

  // Reclaim requests
  async getUserReclaimRequests(userAddress: string): Promise<ReclaimRequest[]> {
    return this.request<ReclaimRequest[]>(`/reclaim/requests/${userAddress}`);
  }

  async getPendingReclaimRequests(userAddress: string): Promise<ReclaimRequest[]> {
    return this.request<ReclaimRequest[]>(`/reclaim/requests/${userAddress}/pending`);
  }

  async createReclaimRequest(request: {
    user_address: string;
    contract_address: string;
    token_id: string;
  }): Promise<ReclaimRequest> {
    return this.request<ReclaimRequest>('/reclaim/requests', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async deleteReclaimRequest(requestId: number): Promise<void> {
    await this.request(`/reclaim/requests/${requestId}`, {
      method: 'DELETE',
    });
  }

  // Batch operations
  async getUserBatches(userAddress: string): Promise<ReclaimBatch[]> {
    return this.request<ReclaimBatch[]>(`/reclaim/batches/${userAddress}`);
  }

  async createBatchReclaim(batchRequest: CreateBatchReclaimRequest): Promise<{
    batch: ReclaimBatch;
    requests: ReclaimRequest[];
  }> {
    return this.request('/reclaim/batches', {
      method: 'POST',
      body: JSON.stringify(batchRequest),
    });
  }

  async getBatchDetails(batchId: number): Promise<{
    batch: ReclaimBatch;
    requests: ReclaimRequest[];
  }> {
    return this.request(`/reclaim/batches/details/${batchId}`);
  }

  // Check if NFTs are already reclaimed
  async checkNFTReclaimStatus(userAddress: string, nfts: { contractAddress: string; tokenId: string }[]): Promise<{
    [key: string]: {
      isReclaimed: boolean;
      status?: string;
      reclaimRequest?: ReclaimRequest;
    }
  }> {
    try {
      const userRequests = await this.getUserReclaimRequests(userAddress);
      const result: { [key: string]: { isReclaimed: boolean; status?: string; reclaimRequest?: ReclaimRequest } } = {};

      nfts.forEach(nft => {
        const key = `${nft.contractAddress}-${nft.tokenId}`;
        const existingRequest = userRequests.find(
          req => req.contract_address.toLowerCase() === nft.contractAddress.toLowerCase() &&
                 req.token_id === nft.tokenId
        );

        if (existingRequest) {
          result[key] = {
            isReclaimed: existingRequest.status === 'completed',
            status: existingRequest.status,
            reclaimRequest: existingRequest
          };
        } else {
          result[key] = {
            isReclaimed: false
          };
        }
      });

      return result;
    } catch (error) {
      console.error('Error checking NFT reclaim status:', error);
      // Return all as not reclaimed if check fails
      const result: { [key: string]: { isReclaimed: boolean } } = {};
      nfts.forEach(nft => {
        const key = `${nft.contractAddress}-${nft.tokenId}`;
        result[key] = { isReclaimed: false };
      });
      return result;
    }
  }

  // Health check
  async healthCheck(): Promise<{ message: string; timestamp: string }> {
    const url = `${API_BASE_URL.replace('/api', '')}/health`;
    const response = await fetch(url);
    const data = await response.json();
    return data;
  }
}

export const reclaimApi = new ReclaimApiService();