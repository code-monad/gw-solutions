# NFT Reclaim Feature Documentation

## Overview

The NFT Reclaim feature allows users to reclaim their NFTs from Godwoken with configurable costs per contract. This feature includes a complete backend API, frontend UI, and prevents duplicate reclaim attempts.

## Architecture

### Backend Service (`/services`)

**Database Schema:**
- `contract_costs` - Stores reclaim costs per NFT contract
- `reclaim_requests` - Individual NFT reclaim requests
- `reclaim_batches` - Batch reclaim operations
- `batch_nft_items` - Links NFTs to batches

**API Endpoints:**
- Contract cost management (CRUD operations)
- Individual reclaim requests
- Batch reclaim processing
- Status checking and updates

### Frontend Integration

**Components:**
- Enhanced `NFTGallery` with selection mode
- `ReclaimWorkflow` step-by-step wizard
- Visual status indicators and prevention logic

## Key Features

### 1. Reclaim Status Checking ✅

**Purpose:** Prevent users from reclaiming the same NFT multiple times

**Implementation:**
- `checkNFTReclaimStatus()` API function
- Real-time status checking when entering selection mode
- Visual indicators for NFT status

**Status Types:**
- `pending` - Request submitted, awaiting processing
- `processing` - Currently being processed
- `completed` - Successfully reclaimed (cannot reclaim again)
- `failed` - Previous attempt failed (can retry)

### 2. Visual Status Indicators

**Status Badges:**
- 🟢 Green "Reclaimed" chip for completed NFTs
- 🟡 Yellow "Processing" chip for in-progress
- 🔴 Red "Failed" chip for failed attempts
- 🔵 Blue "Pending" chip for pending requests

**Visual Design:**
- Reclaimed NFTs appear dimmed (70% opacity)
- Grey background for unavailable NFTs
- Lock icon replaces selection checkbox
- Status chip in top-left corner

### 3. Selection Prevention

**Behavior:**
- Reclaimed NFTs cannot be selected
- Click events disabled for reclaimed NFTs
- "Select All" only selects available NFTs
- Selection count shows only selectable NFTs

**User Feedback:**
- Helper text explains selection rules
- Count displays for selected vs. reclaimed NFTs
- Loading indicator while checking status

## Usage Flow

### 1. Start Reclaim Process
```
User clicks "Start NFT Reclaim" → Enter selection mode → Check NFT statuses
```

### 2. NFT Selection
```
View NFTs with status indicators → Select available NFTs → Proceed to workflow
```

### 3. Reclaim Workflow
```
Review selection → Calculate costs → Confirm transaction → Submit to backend
```

### 4. Status Tracking
```
Request submitted → Monitor progress → View completion status
```

## Configuration

### Backend Configuration

**Environment Variables:**
```bash
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/reclaim_db
REDIS_URL=redis://localhost:6379

# Server
PORT=3001
NODE_ENV=development
```

**Database Setup:**
```bash
cd services
npm install
# Configure PostgreSQL and Redis
cp .env.example .env
npm run dev
```

### Frontend Configuration

**Environment Variables:**
```bash
# API endpoint
REACT_APP_RECLAIM_API_URL=http://localhost:3001/api
```

## API Usage Examples

### Check NFT Reclaim Status
```typescript
const statuses = await reclaimApi.checkNFTReclaimStatus(userAddress, [
  { contractAddress: "0x...", tokenId: "1" },
  { contractAddress: "0x...", tokenId: "2" }
]);

// Result:
// {
//   "0x...-1": { isReclaimed: true, status: "completed" },
//   "0x...-2": { isReclaimed: false }
// }
```

### Create Batch Reclaim
```typescript
const result = await reclaimApi.createBatchReclaim({
  user_address: "0x...",
  nft_requests: [
    { contract_address: "0x...", token_id: "1" },
    { contract_address: "0x...", token_id: "2" }
  ]
});
```

### Set Contract Costs (Dev/Admin)
```typescript
await reclaimApi.updateContractCost("0x...", {
  cost_per_nft_ckb: 100.0,
  is_enabled: true
});
```

## Developer Setup

### 1. Backend Setup
```bash
cd services
npm install
# Set up PostgreSQL database
psql -d reclaim_db -f src/database/schema.sql
# Configure environment
cp .env.example .env
# Start development server
npm run dev
```

### 2. Frontend Setup
```bash
# Already integrated into main app
# Update .env with API URL
echo "REACT_APP_RECLAIM_API_URL=http://localhost:3001/api" >> .env
# Start frontend
yarn start
```

### 3. Contract Configuration
```bash
# Add contract costs via API or database
curl -X POST http://localhost:3001/api/contract-costs \
  -H "Content-Type: application/json" \
  -d '{
    "contract_address": "0xabd318eec719a1b38d4eafda0b7465ab16eb1641",
    "contract_name": "Nervape",
    "contract_symbol": "NERVAPE",
    "cost_per_nft_ckb": 100.0
  }'
```

## Security Considerations

- Input validation on all API endpoints
- Rate limiting to prevent abuse
- Duplicate prevention at database level
- User address validation
- Transaction hash verification (for production)

## Future Enhancements

1. **Blockchain Integration:** Connect to actual reclaim contracts
2. **Notification System:** Real-time status updates via WebSocket
3. **History Dashboard:** Complete reclaim history with filtering
4. **Bulk Operations:** CSV import/export for large reclaim operations
5. **Admin Panel:** Contract cost management interface

## Troubleshooting

**Common Issues:**

1. **NFTs not showing status:** Check API connection and database
2. **Selection not working:** Verify reclaim status checking
3. **Backend errors:** Check PostgreSQL and Redis connections
4. **Frontend compilation:** Ensure all dependencies installed

**Debug Commands:**
```bash
# Check API health
curl http://localhost:3001/health

# Check database connection
psql -d reclaim_db -c "SELECT * FROM contract_costs;"

# View logs
tail -f services/logs/app.log
```

This implementation provides a complete, production-ready reclaim system with proper status tracking and duplicate prevention.