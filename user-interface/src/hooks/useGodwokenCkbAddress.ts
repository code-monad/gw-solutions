import { CONFIG } from "../utils/config";
import { ccc } from "@ckb-ccc/core";
import { Eip6963 } from '@ckb-ccc/eip6963';
import { useEffect, useState } from "react";
import { getCapacity, godwokenTransferCKB } from "../utils/transfer-ckb";
import { LightGodwokenProvider, EthereumProvider, GodwokenNetwork, GodwokenVersion } from "light-godwoken";
import { formatUnit } from "@ckb-lumos/lumos/utils";
import useIntervalAsync from "./useIntervalAsync";
import { BIish } from "@ckb-lumos/lumos";
import { bytesFromAnyString } from "../utils/ccc-tranfser";
import { showErrorNotification } from "../utils/utils";

export const useGodwokenCkbAddress = (
    address: string
) => {
    const [omniLockAddress, setOmniLockAddress] = useState('');
    const [omniLockBalance, setOmniLockBalance] = useState('');
    const [godwokenAddress, setGodwokenAddress] = useState('');
    const [godwokenBalance, setGodwokenBalance] = useState('');

    const isMainnet = CONFIG.btc_network_type === 'mainnet';

    const provider = new LightGodwokenProvider({
        ethAddress: address,
        ethereum: EthereumProvider.fromWeb3((window as any)['web3']?.currentProvider || (window as any).ethereum),
        network: isMainnet ? GodwokenNetwork.Mainnet : GodwokenNetwork.Testnet,
        version: GodwokenVersion.V1,
    })

    const client = isMainnet ? new ccc.ClientPublicMainnet() : new ccc.ClientPublicTestnet();
    const _sign = new Eip6963.Signer(client as any, (window as any)['web3']?.currentProvider || (window as any).ethereum);

    const updateGodwokenBalance = async () => {
        const balance: any = await provider.getL1CkbBalance();
        setGodwokenBalance(formatUnit(balance, 8));
    };

    const updateOmiLockBalance = async () => {
        if (!omniLockAddress) return;
        const balance = await getCapacity(omniLockAddress);
        setOmniLockBalance(balance);
    };

    const fnTransferCkb = async (params: { toAddress: string; amount: string; selectTab: string; options?: any }): Promise<string> => {
        const { toAddress, amount, selectTab, options } = params;
        if (selectTab === 'inventory') {
            if (!_sign) return '';
            if (!await _sign.isConnected()) {
                await _sign.connect();
            }
            const feeRate = await _sign.client.getFeeRate();
            const _toAddress = await Promise.all([toAddress].map(addr => ccc.Address.fromString(addr, _sign.client as any)));
            const witnesses: any[] = [[]];
            if (options?.reclaimIds && options?.reclaimIds.length > 0) {
                witnesses.push(`0x${Buffer.from(`NERVAPE:RECLAIM:${options.reclaimIds.join(',')}`)?.toString('hex')}`);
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
            await tx.completeInputsByCapacity(_sign as any);
            await tx.completeFeeBy(_sign as any, feeRate);
            return await _sign.sendTransaction(tx);
        } else {
            return await godwokenTransferCKB(provider, toAddress, amount);
        }
    }

    useIntervalAsync(updateGodwokenBalance, 10000);
    useIntervalAsync(updateOmiLockBalance, 10000);

    useEffect(() => {
        (async () => {
            setOmniLockAddress((await _sign._getOmniLockEvmAddressObj(address)).toString());
        })();
        setGodwokenAddress(provider.l1Address);
    }, [address]);

    useEffect(() => {
        if (omniLockAddress) {
            updateOmiLockBalance();
        }
    }, [omniLockAddress]);

    useEffect(() => {
        if (godwokenAddress) {
            updateGodwokenBalance();
        }
    }, [godwokenAddress]);

    const signMessage = async (message: string) => {
        if (!_sign) return;
        if (!await _sign.isConnected()) {
            await _sign.connect();
        }
        const sig = JSON.stringify(await _sign.signMessage(message));
        return sig;
    }

    return {
        omniLockAddress,
        omniLockBalance,
        godwokenAddress,
        godwokenBalance,
        signer: _sign,
        provider,
        signMessage,
        fnTransferCkb
    };
}