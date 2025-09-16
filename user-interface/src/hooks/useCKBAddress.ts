import { useEffect, useState, useCallback, useRef } from "react";
import { CONFIG } from "../utils/config";
import { ccc } from "@ckb-ccc/core";
import { Eip6963 } from '@ckb-ccc/eip6963';
import { getCapacity, godwokenTransferCKB } from "../utils/transfer-ckb";
import { LightGodwokenProvider, EthereumProvider, GodwokenNetwork, GodwokenVersion } from "light-godwoken";
import { formatUnit } from "@ckb-lumos/lumos/utils";
import useIntervalAsync from "./useIntervalAsync";
import { bytesFromAnyString } from "../utils/ccc-tranfser";
import { showErrorNotification } from "../utils/utils";

interface CKBAddressState {
  omniLockAddress: string;
  omniLockBalance: string;
  godwokenAddress: string;
  godwokenBalance: string;
  isLoading: boolean;
  error: string | null;
}

export const useCKBAddress = (ethAddress: string | null) => {
  const [state, setState] = useState<CKBAddressState>({
    omniLockAddress: '',
    omniLockBalance: '',
    godwokenAddress: '',
    godwokenBalance: '',
    isLoading: false,
    error: null,
  });

  const [provider, setProvider] = useState<LightGodwokenProvider | null>(null);
  const [signer, setSigner] = useState<any>(null);
  const initializationRef = useRef<Promise<void> | null>(null);

  const isMainnet = CONFIG.btc_network_type === 'mainnet';

  // Async initialization that doesn't block the UI
  const initializeAsync = useCallback(async (address: string) => {
    try {
      // Check if web3 or ethereum is available
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        // Initialize provider first (fast operation)
        const lightGodwokenProvider = new LightGodwokenProvider({
          ethAddress: address,
          ethereum: EthereumProvider.fromWeb3((window as any).ethereum),
          network: isMainnet ? GodwokenNetwork.Mainnet : GodwokenNetwork.Testnet,
          version: GodwokenVersion.V1,
        });

        const client = isMainnet ? new ccc.ClientPublicMainnet() : new ccc.ClientPublicTestnet();
        const ckbSigner = new Eip6963.Signer(client as any, (window as any).ethereum);

        setProvider(lightGodwokenProvider);
        setSigner(ckbSigner);

        // Set Godwoken address immediately (synchronous)
        setState(prev => ({
          ...prev,
          godwokenAddress: lightGodwokenProvider.l1Address,
        }));

        // Generate OmniLock address asynchronously (slow operation)
        try {
          const omniLockAddr = (await ckbSigner._getOmniLockEvmAddressObj(address)).toString();
          setState(prev => ({
            ...prev,
            omniLockAddress: omniLockAddr,
          }));
        } catch (error) {
          console.error('Error generating OmniLock address:', error);
          setState(prev => ({
            ...prev,
            error: 'Failed to generate OmniLock address',
          }));
        }
      } else {
        setState(prev => ({
          ...prev,
          error: 'MetaMask not detected',
        }));
      }
    } catch (error) {
      console.error('Error initializing CKB addresses:', error);
      setState(prev => ({
        ...prev,
        error: 'Failed to initialize CKB addresses',
      }));
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [isMainnet]);

  // Initialize when address changes
  useEffect(() => {
    if (!ethAddress) {
      setState({
        omniLockAddress: '',
        omniLockBalance: '',
        godwokenAddress: '',
        godwokenBalance: '',
        isLoading: false,
        error: null,
      });
      setProvider(null);
      setSigner(null);
      initializationRef.current = null;
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    // Prevent multiple concurrent initializations
    if (initializationRef.current) {
      return;
    }

    // Start async initialization without blocking
    initializationRef.current = initializeAsync(ethAddress);
  }, [ethAddress, initializeAsync]);

  // Update Godwoken balance - made truly async
  const updateGodwokenBalance = useCallback(async () => {
    if (!provider) return;
    try {
      // Use setTimeout to make this non-blocking
      setTimeout(async () => {
        try {
          const balance: any = await provider.getL1CkbBalance();
          setState(prev => ({
            ...prev,
            godwokenBalance: formatUnit(balance, 8)
          }));
        } catch (error) {
          console.error('Error updating Godwoken balance:', error);
        }
      }, 0);
    } catch (error) {
      console.error('Error updating Godwoken balance:', error);
    }
  }, [provider]);

  // Update OmniLock balance - made truly async
  const updateOmniLockBalance = useCallback(async () => {
    if (!state.omniLockAddress) return;
    try {
      // Use setTimeout to make this non-blocking
      setTimeout(async () => {
        try {
          const balance = await getCapacity(state.omniLockAddress);
          setState(prev => ({
            ...prev,
            omniLockBalance: balance
          }));
        } catch (error) {
          console.error('Error updating OmniLock balance:', error);
        }
      }, 0);
    } catch (error) {
      console.error('Error updating OmniLock balance:', error);
    }
  }, [state.omniLockAddress]);

  // Transfer CKB function
  const transferCKB = useCallback(async (params: {
    toAddress: string;
    amount: string;
    selectTab: string;
    options?: any;
  }): Promise<string> => {
    const { toAddress, amount, selectTab, options } = params;

    if (!signer || !provider) {
      throw new Error('CKB provider not initialized');
    }

    if (selectTab === 'inventory') {
      if (!await signer.isConnected()) {
        await signer.connect();
      }

      const feeRate = await signer.client.getFeeRate();
      const _toAddress = await Promise.all([toAddress].map(addr => ccc.Address.fromString(addr, signer.client as any)));
      const witnesses: any[] = [[]];

      if (options?.reclaimIds && options?.reclaimIds.length > 0) {
        witnesses.push(`0x${Buffer.from(`NERVAPE:RECLAIM:${options.reclaimIds.join(',')}`).toString('hex')}`);
      }

      const tx = ccc.Transaction.from({
        outputs: _toAddress.map(({ script }) => ({ lock: script })),
        outputsData: [bytesFromAnyString('')],
        witnesses,
      });

      tx.outputs.forEach((output, index) => {
        if (output.capacity > ccc.fixedPointFrom(amount)) {
          showErrorNotification({
            message: 'Request Error',
            description: 'Insufficient capacity at output to store data'
          });
          return;
        }
        output.capacity = ccc.fixedPointFrom(amount);
      });

      await tx.completeInputsByCapacity(signer as any);
      await tx.completeFeeBy(signer as any, feeRate);
      return await signer.sendTransaction(tx);
    } else {
      return await godwokenTransferCKB(provider, toAddress, amount);
    }
  }, [signer, provider]);

  // Sign message function
  const signMessage = useCallback(async (message: string): Promise<string> => {
    if (!signer) {
      throw new Error('CKB signer not initialized');
    }

    if (!await signer.isConnected()) {
      await signer.connect();
    }

    const sig = JSON.stringify(await signer.signMessage(message));
    return sig;
  }, [signer]);

  // Auto-update balances with longer intervals to reduce load
  useIntervalAsync(updateGodwokenBalance, 30000); // 30 seconds instead of 10
  useIntervalAsync(updateOmniLockBalance, 30000); // 30 seconds instead of 10

  // Update balances when addresses are set - but async
  useEffect(() => {
    if (state.omniLockAddress) {
      // Delay initial balance fetch to not block UI
      setTimeout(() => {
        updateOmniLockBalance();
      }, 1000);
    }
  }, [state.omniLockAddress, updateOmniLockBalance]);

  useEffect(() => {
    if (state.godwokenAddress) {
      // Delay initial balance fetch to not block UI
      setTimeout(() => {
        updateGodwokenBalance();
      }, 1000);
    }
  }, [state.godwokenAddress, updateGodwokenBalance]);

  return {
    ...state,
    signer,
    provider,
    signMessage,
    transferCKB,
    updateGodwokenBalance,
    updateOmniLockBalance,
  };
};