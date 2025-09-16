export const CKB_CONFIG = {
  // Determine network based on environment or chain ID
  get isMainnet() {
    return process.env.REACT_APP_CKB_NETWORK === 'mainnet';
  },

  // Godwoken network config
  get godwokenNetwork() {
    return this.isMainnet ? 'mainnet' : 'testnet';
  }
};