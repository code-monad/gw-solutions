export const CONFIG = {
  btc_network_type: process.env.REACT_APP_CKB_NETWORK === 'mainnet' ? 'mainnet' : 'testnet',
  ckb_network: process.env.REACT_APP_CKB_NETWORK === 'mainnet' ? 'mainnet' : 'testnet'
};