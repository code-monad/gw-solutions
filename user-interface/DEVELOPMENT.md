# Development Guide

## Frontend Development

### Prerequisites
- Node.js 16 or higher
- Yarn package manager
- MetaMask browser extension

### Initial Setup

1. Install dependencies:
```bash
yarn install
```

2. Configure environment variables:
```bash
cp .env.example .env
```

3. Start development server:
```bash
yarn start
```

The application will be available at `http://localhost:3000`

### Development Scripts

```bash
yarn start            # Start development server
yarn build            # Build for production
yarn test             # Run tests
yarn lint             # Run linting
yarn typecheck        # Run TypeScript checks
```

### Environment Variables

Required for development:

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

### MetaMask Setup

Configure MetaMask with Godwoken network:

- **Network Name**: Godwoken Mainnet
- **RPC URL**: https://v1.mainnet.godwoken.io/rpc
- **Chain ID**: 0x116ea (71762)
- **Currency Symbol**: CKB
- **Block Explorer**: https://gwscan.com

### Development Mode

Enable development mode to test with different addresses without connecting MetaMask:

1. Set `REACT_APP_DEV_MODE=true` in `.env`
2. Configure `REACT_APP_DEV_PRETEND_ADDRESS` with test address
3. Restart development server

### Testing Workflow

1. Connect MetaMask to Godwoken network
2. Browse NFT gallery to view ERC721 tokens
3. Configure contract filtering in settings
4. Select NFTs for reclaim operation
5. Test payment flow with CKB transfers
6. Verify batch operations and status tracking

### Common Development Tasks

#### Adding New NFT Contracts
1. Update contract configuration via backend API
2. Test filtering behavior in gallery
3. Verify cost calculation accuracy

#### Modifying Payment Methods
1. Update CKB transfer utilities in `src/services/ckbTransfer.ts`
2. Test both retiring Godwoken and direct CKB methods
3. Verify balance checking and transaction signing

#### UI Component Changes
1. Follow Material-UI design patterns
2. Maintain responsive layout principles
3. Test wallet connection states
4. Verify loading and error states

### Debugging

#### MetaMask Issues
- Check network configuration matches environment
- Verify contract addresses are correct
- Monitor browser console for connection errors

#### API Integration
- Confirm backend services are running
- Check API endpoint responses
- Verify request payload validation

#### Transaction Failures
- Verify sufficient CKB balance
- Check transaction gas fees
- Monitor network connectivity

### Code Quality

- Use TypeScript for type safety
- Follow existing component patterns
- Implement proper error handling
- Add loading states for async operations
- Write descriptive commit messages