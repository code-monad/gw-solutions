# NFT Reclaim Interface

A React application for reclaiming NFTs from Godwoken network with CKB payment integration.

## Overview

This application provides a user interface for:
- Connecting MetaMask wallets to Godwoken network
- Browsing and selecting NFTs for reclaim
- Processing payments via retiring Godwoken addresses or direct CKB transactions
- Managing reclaim requests and batch operations

## Architecture

- **Frontend**: React with TypeScript and Material-UI
- **Backend**: Node.js with Express and PostgreSQL
- **Blockchain**: Integration with CKB and Godwoken networks
- **Wallet**: MetaMask integration for both Ethereum and CKB transactions

## Prerequisites

- Node.js (v16 or higher)
- Yarn package manager
- MetaMask browser extension
- Docker and Docker Compose (for backend services)

## Installation

1. Clone the repository
2. Install frontend dependencies:
   ```bash
   yarn install
   ```
3. Set up backend services:
   ```bash
   cd services
   docker-compose up -d
   ```

## Configuration

Create a `.env` file with the following variables:

```env
# Development Settings
REACT_APP_DEV_MODE=true
REACT_APP_DEV_PRETEND_ADDRESS=0x3676a5aa53928739c438dd4d7bc411c3e3e9e91a

# Network Configuration
REACT_APP_CKB_NETWORK=mainnet

# NFT Contract Filtering
REACT_APP_NFT_STRICT_FILTER=true
REACT_APP_ALLOW_CUSTOM_CONTRACTS=true
REACT_APP_MAX_CUSTOM_CONTRACTS=20

# API Configuration
REACT_APP_RECLAIM_API_URL=http://localhost:3001/api
REACT_APP_RECLAIM_CKB_ADDRESS=ckb1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsq0dgre2x6v6dqhz9n0jp48dxgdv3zxwtyqm47yhy
```

## Development

Start the development server:
```bash
yarn start
```

Build for production:
```bash
yarn build
```

## Features

### Wallet Integration
- MetaMask connection for Godwoken network (Chain ID: 0x116ea)
- CKB address generation from Ethereum addresses
- Multiple payment methods support

### NFT Management
- Gallery view of user's ERC721 tokens
- Contract filtering with whitelist support
- Batch selection for reclaim operations

### Payment Processing
- Retiring Godwoken address transfers
- Direct CKB Layer 1 transactions via MetaMask signing
- Real-time balance checking and validation

### Reclaim Workflow
- Multi-step guided process
- Cost calculation per NFT contract
- Transaction verification and status tracking

## Network Configuration

The application supports both mainnet and testnet:
- Mainnet: Set `REACT_APP_CKB_NETWORK=mainnet`
- Testnet: Set `REACT_APP_CKB_NETWORK=testnet`

## Payment Methods

1. **Retiring Godwoken Address**: Transfer CKB from old Godwoken L2 addresses
2. **CKB MetaMask Signing**: Sign CKB transactions directly using MetaMask

## Backend Services

The backend provides APIs for:
- Contract cost management
- Reclaim request processing
- Batch operation handling
- Transaction status tracking

See `services/README.md` for detailed backend documentation.

## Troubleshooting

### Common Issues

**MetaMask Connection**
- Ensure MetaMask is installed and connected to Godwoken network
- Check network configuration matches environment settings

**Transaction Failures**
- Verify sufficient CKB balance for transactions
- Confirm contract addresses are whitelisted
- Check transaction gas fees and network congestion

**API Errors**
- Ensure backend services are running via Docker Compose
- Verify API URL configuration in environment variables
- Check database connectivity and schema initialization

## License

This project is proprietary software developed for GW Solutions.