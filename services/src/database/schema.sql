-- Create database schema for NFT reclaim workflow

-- Contract costs table - stores reclaim costs per contract
CREATE TABLE contract_costs (
    id SERIAL PRIMARY KEY,
    contract_address VARCHAR(42) NOT NULL UNIQUE,
    contract_name VARCHAR(255) NOT NULL,
    contract_symbol VARCHAR(50) NOT NULL,
    cost_per_nft_ckb DECIMAL(20, 8) NOT NULL DEFAULT 100.0,
    is_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- NFT reclaim requests table - tracks individual reclaim requests
CREATE TABLE reclaim_requests (
    id SERIAL PRIMARY KEY,
    user_address VARCHAR(42) NOT NULL,
    contract_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, failed
    cost_ckb DECIMAL(20, 8) NOT NULL,
    transaction_hash VARCHAR(66),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_address, contract_address, token_id)
);

-- Batch reclaim sessions - groups multiple NFTs in one reclaim operation
CREATE TABLE reclaim_batches (
    id SERIAL PRIMARY KEY,
    user_address VARCHAR(42) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, failed
    total_cost_ckb DECIMAL(20, 8) NOT NULL,
    nft_count INTEGER NOT NULL,
    transaction_hash VARCHAR(66),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Link individual NFT requests to batches
CREATE TABLE batch_nft_items (
    id SERIAL PRIMARY KEY,
    batch_id INTEGER REFERENCES reclaim_batches(id) ON DELETE CASCADE,
    reclaim_request_id INTEGER REFERENCES reclaim_requests(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_contract_costs_address ON contract_costs(contract_address);
CREATE INDEX idx_reclaim_requests_user ON reclaim_requests(user_address);
CREATE INDEX idx_reclaim_requests_status ON reclaim_requests(status);
CREATE INDEX idx_reclaim_batches_user ON reclaim_batches(user_address);
CREATE INDEX idx_reclaim_batches_status ON reclaim_batches(status);

-- Insert default contract costs (example)
INSERT INTO contract_costs (contract_address, contract_name, contract_symbol, cost_per_nft_ckb) VALUES
('0xabd318eec719a1b38d4eafda0b7465ab16eb1641', 'Nervape', 'NERVAPE', 100.0);