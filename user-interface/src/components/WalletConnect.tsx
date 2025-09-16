import React from 'react';
import { useWallet } from '../hooks/useWallet';
import CKBAddressInfo from './CKBAddressInfo';

const WalletConnect: React.FC = () => {
  const {
    account,
    isConnected,
    chainId,
    balance,
    isLoading,
    error,
    connectWallet,
    disconnectWallet,
    isDevelopmentMode,
    pretendAddress,
  } = useWallet();

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getNetworkName = (chainId: string) => {
    const networks: { [key: string]: string } = {
      '0x1': 'Ethereum Mainnet',
      '0x5': 'Goerli Testnet',
      '0x11155111': 'Sepolia Testnet',
      '0x89': 'Polygon Mainnet',
      '0x13881': 'Polygon Mumbai',
      '0x116ea': 'Godwoken Mainnet',
    };
    return networks[chainId] || `Chain ID: ${chainId}`;
  };

  return (
    <div className="card">
      <h2>MetaMask Wallet Connection</h2>

      {!isConnected ? (
        <div>
          <p>Connect your MetaMask wallet to get started</p>
          <button
            className="button"
            onClick={connectWallet}
            disabled={isLoading}
          >
            {isLoading ? 'Connecting...' : 'Connect Wallet'}
          </button>
        </div>
      ) : (
        <div>
          <div style={{ marginBottom: '16px' }}>
            <h3>Wallet Connected</h3>
            <p><strong>Address:</strong> {formatAddress(account!)}</p>
            {isDevelopmentMode && pretendAddress && (
              <p style={{ color: '#ff9800', fontSize: '12px' }}>
                🧑‍💻 <strong>Development Mode:</strong> Pretending to be this address
              </p>
            )}
            <p><strong>Network:</strong> {getNetworkName(chainId!)}</p>
            {balance && (
              <p><strong>Balance:</strong> {parseFloat(balance).toFixed(4)} CKB</p>
            )}
          </div>

          <div>
            <button
              className="button"
              onClick={disconnectWallet}
              style={{ backgroundColor: '#dc3545', marginRight: '10px' }}
            >
              Disconnect
            </button>
            <p style={{ fontSize: '12px', color: '#6c757d', marginTop: '8px' }}>
              Note: To fully disconnect, you may need to manually disconnect in MetaMask settings.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="error">
          <p>{error}</p>
        </div>
      )}

      {/* CKB Address Info - Only show when connected */}
      {isConnected && (
        <div style={{ marginTop: '20px' }}>
          <CKBAddressInfo
            ethAddress={account}
            isVisible={true}
          />
        </div>
      )}
    </div>
  );
};

export default WalletConnect;