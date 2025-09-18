export interface ContractCost {
  id: number;
  contract_address: string;
  contract_name: string;
  contract_symbol: string;
  cost_per_nft_ckb: number;
  is_enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ReclaimRequest {
  id: number;
  user_address: string;
  contract_address: string;
  token_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  cost_ckb: number;
  transaction_hash?: string;
  created_at: Date;
  updated_at: Date;
}

export interface ReclaimBatch {
  id: number;
  user_address: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  total_cost_ckb: number;
  nft_count: number;
  transaction_hash?: string;
  created_at: Date;
  updated_at: Date;
}

export interface BatchNftItem {
  id: number;
  batch_id: number;
  reclaim_request_id: number;
  created_at: Date;
}

export interface CreateReclaimRequestDto {
  user_address: string;
  contract_address: string;
  token_id: string;
}

export interface CreateBatchReclaimDto {
  user_address: string;
  nft_requests: {
    contract_address: string;
    token_id: string;
  }[];
}

export interface UpdateContractCostDto {
  cost_per_nft_ckb: number;
  is_enabled?: boolean;
}