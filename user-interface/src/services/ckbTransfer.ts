import { ccc } from "@ckb-ccc/core";
import { Cell, commons, config, helpers, Script } from "@ckb-lumos/lumos";
import { BI, Indexer } from "@ckb-lumos/lumos";
import { formatUnit, parseUnit } from "@ckb-lumos/lumos/utils";
import { payFeeByOutput, predefinedSporeConfigs } from "@spore-sdk/core";
import { LightGodwokenProvider, EthereumProvider, GodwokenNetwork, GodwokenVersion, LightGodwokenV1 } from "light-godwoken";

// Configuration for CKB transfer
const CKB_CONFIG = {
  network: process.env.REACT_APP_CKB_NETWORK || 'mainnet',
  reclaimAddress: process.env.REACT_APP_RECLAIM_CKB_ADDRESS || '0x1234567890123456789012345678901234567890', // TODO: Set actual address
};

export function parseAddressToLockscript(address: string): Script {
  return helpers.parseAddress(
    address,
    {
      config: CKB_CONFIG.network === 'testnet' ? config.TESTNET : config.MAINNET
    }
  )
}

export async function getCapacity(address: string): Promise<string> {
  const indexerAddress = CKB_CONFIG.network === 'testnet'
    ? predefinedSporeConfigs.Testnet.ckbIndexerUrl
    : predefinedSporeConfigs.Mainnet.ckbIndexerUrl;
  const indexer = new Indexer(indexerAddress);
  let totalCollectCapacity = BI.from(0);
  const collector = indexer.collector({
    lock: parseAddressToLockscript(address),
    type: "empty"
  })
  for await (const cell of collector.collect()) {
    totalCollectCapacity = totalCollectCapacity.add(cell.cellOutput.capacity);
  }
  return formatUnit(totalCollectCapacity, 'ckb');
}

export async function CCCTransferCKB(fromAddress: string, toAddress: string, amount: string) {
  //lumos config
  const lumosConfig = CKB_CONFIG.network === 'testnet' ? config.TESTNET : config.MAINNET;

  //indexer
  const indexerAddress = CKB_CONFIG.network === 'testnet'
    ? predefinedSporeConfigs.Testnet.ckbIndexerUrl
    : predefinedSporeConfigs.Mainnet.ckbIndexerUrl;
  const indexer = new Indexer(indexerAddress);

  //address lock parse
  const fromAddressLockScript = parseAddressToLockscript(fromAddress);
  const toAddressLockScript = parseAddressToLockscript(toAddress);

  //amount
  const amountInShannon = BI.from(parseFloat(amount) * 10 ** 8);

  //init transaction skeleton
  let txSkeleton = helpers.TransactionSkeleton({
    cellProvider: indexer
  });

  //collected UTXO and Total Capacity
  const collectedCells: Cell[] = [];
  let totalCollectCapacity = BI.from(0);

  //init collector
  const collector = indexer.collector({
    lock: fromAddressLockScript,
    type: "empty"
  })

  //collect UXTO from sender lock
  for await (const cell of collector.collect()) {
    totalCollectCapacity = totalCollectCapacity.add(cell.cellOutput.capacity);
    collectedCells.push(cell);
    if (BI.from(totalCollectCapacity).gte(amountInShannon)) break;
  }

  //To Receiver Address
  const outputCell: Cell[] = [{
    cellOutput: {
      capacity: BI.from(amountInShannon).toHexString(),
      lock: toAddressLockScript,
    },
    data: "0x",
  }];

  // Change for sender address
  if (totalCollectCapacity.sub(amountInShannon).toNumber()) {
    outputCell.push({
      cellOutput: {
        capacity: totalCollectCapacity.sub(amountInShannon).toHexString(),
        lock: fromAddressLockScript,
      },
      data: '0x'
    })
  }

  //Construct txSkeleton
  txSkeleton = txSkeleton.update('inputs', (inputs) => inputs.push(...collectedCells));
  txSkeleton = txSkeleton.update('outputs', (outputs) => outputs.push(...outputCell));
  txSkeleton = txSkeleton.update("cellDeps", (cellDeps) =>
    cellDeps.push(
      {
        outPoint: {
          txHash: lumosConfig.SCRIPTS.OMNILOCK?.TX_HASH!!,
          index: lumosConfig.SCRIPTS.OMNILOCK?.INDEX!!,
        },
        depType: lumosConfig.SCRIPTS.OMNILOCK?.DEP_TYPE!!,
      },
      {
        outPoint: {
          txHash: lumosConfig.SCRIPTS.SECP256K1_BLAKE160!!.TX_HASH,
          index: lumosConfig.SCRIPTS.SECP256K1_BLAKE160!!.INDEX,
        },
        depType: lumosConfig.SCRIPTS.SECP256K1_BLAKE160!!.DEP_TYPE,
      }
    )
  );
  txSkeleton = await payFeeByOutput({
    txSkeleton,
    outputIndex: 0,
    feeRate: 3000,
    config: CKB_CONFIG.network === 'testnet' ? predefinedSporeConfigs.Testnet : predefinedSporeConfigs.Mainnet
  })
  return txSkeleton
}

export async function godwokenTransferCKB(provider: LightGodwokenProvider, toAddress: string, amount: string): Promise<string> {
  const godwoken = new LightGodwokenV1(provider);

  const txHash = await godwoken.l1Transfer({
    toAddress: toAddress.trim(),
    amount: parseStringToBI(amount, 8).toHexString(),
  })
  return txHash;
}

export const parseStringToBI = (value: string, decimals: number = 0): BI => {
  const valueArray = value.split(".");
  if (valueArray.length === 2) {
    let result = BI.from(valueArray[0]).mul(BI.from(10).pow(decimals));
    if (valueArray[1] !== "") {
      result = result.add(BI.from(valueArray[1]).mul(BI.from(10).pow(decimals - valueArray[1].length)));
    }
    return result;
  } else if (valueArray.length === 1) {
    return BI.from(value).mul(BI.from(10).pow(decimals));
  } else {
    throw new Error("input string format error");
  }
};

// Reclaim-specific functions
export function getReclaimAddress(): string {
  return CKB_CONFIG.reclaimAddress;
}

export async function transferForReclaim(
  provider: LightGodwokenProvider,
  userAddress: string,
  amount: number
): Promise<string> {
  const reclaimAddress = getReclaimAddress();
  const amountStr = amount.toString();

  try {
    const txHash = await godwokenTransferCKB(provider, reclaimAddress, amountStr);
    return txHash;
  } catch (error) {
    console.error('Failed to transfer CKB for reclaim:', error);
    throw new Error(`Transfer failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function getUserCKBBalance(userAddress: string): Promise<string> {
  try {
    return await getCapacity(userAddress);
  } catch (error) {
    console.error('Failed to get CKB balance:', error);
    return '0';
  }
}

// Get balance using CCC library for MetaMask-connected addresses
export async function getCKBBalanceViaCCC(address: string): Promise<string> {
  try {
    const { CONFIG } = await import('../utils/config');
    const { ccc } = await import('@ckb-ccc/core');
    const { Eip6963 } = await import('@ckb-ccc/eip6963');

    const isMainnet = CONFIG.btc_network_type === 'mainnet';
    const client = isMainnet ? new ccc.ClientPublicMainnet() : new ccc.ClientPublicTestnet();
    const signer = new Eip6963.Signer(client as any, (window as any)['web3']?.currentProvider || (window as any).ethereum);

    if (!await signer.isConnected()) {
      await signer.connect();
    }

    // Get the omni-lock address for the connected MetaMask account
    const addressObj = await signer._getOmniLockEvmAddressObj(address);
    const ckbAddress = addressObj.toString();

    // Get balance for the CKB address
    return await getCapacity(ckbAddress);
  } catch (error) {
    console.error('Failed to get CKB balance via CCC:', error);
    return '0';
  }
}

// CKB wallet transfer using MetaMask signing with CCC EIP-6963
export async function transferCKBWithMetaMask(fromAddress: string, toAddress: string, amount: string, options?: any): Promise<string> {
  try {
    // Import the hook functionality directly
    const { CONFIG } = await import('../utils/config');
    const { ccc } = await import('@ckb-ccc/core');
    const { Eip6963 } = await import('@ckb-ccc/eip6963');
    const { bytesFromAnyString } = await import('../utils/ccc-tranfser');

    const isMainnet = CONFIG.btc_network_type === 'mainnet';
    const client = isMainnet ? new ccc.ClientPublicMainnet() : new ccc.ClientPublicTestnet();

    // Create EIP-6963 signer using MetaMask
    const signer = new Eip6963.Signer(client as any, (window as any)['web3']?.currentProvider || (window as any).ethereum);

    // Connect if not already connected
    if (!await signer.isConnected()) {
      await signer.connect();
    }

    const feeRate = await signer.client.getFeeRate();

    // Parse the target address
    const targetAddress = await ccc.Address.fromString(toAddress, signer.client as any);

    // Ensure minimum capacity (61 CKB is minimum for a cell with empty data)
    const transferAmount = ccc.fixedPointFrom(amount);
    const minCapacity = ccc.fixedPointFrom("61");

    if (transferAmount < minCapacity) {
      throw new Error(`Transfer amount must be at least 61 CKB, but got ${amount} CKB`);
    }

    // Setup witnesses for reclaim operation
    const witnesses: ccc.HexLike[] = [ccc.hexFrom([])]; // Empty witness for first input
    if (options?.reclaimIds && options?.reclaimIds.length > 0) {
      const reclaimData = `NERVAPE:RECLAIM:${options.reclaimIds.join(',')}`;
      witnesses.push(ccc.hexFrom(Buffer.from(reclaimData, 'utf8')));
    }

    // Create transaction with proper structure
    const tx = ccc.Transaction.from({
      outputs: [{
        lock: targetAddress.script,
        capacity: transferAmount,
      }],
      outputsData: [ccc.hexFrom([])], // Empty data
      witnesses,
    });

    // Complete transaction inputs and fee
    await tx.completeInputsByCapacity(signer);
    await tx.completeFeeBy(signer, feeRate);

    // Sign and send transaction
    return await signer.sendTransaction(tx);

  } catch (error) {
    throw new Error(`CKB MetaMask transfer failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Updated transfer for reclaim that supports both Godwoken and direct CKB wallet
export async function transferForReclaimWithMethod(
  method: 'godwoken' | 'ckb',
  provider: LightGodwokenProvider | null,
  userAddress: string,
  amount: number,
  options?: { reclaimIds?: string[] }
): Promise<string> {
  const reclaimAddress = getReclaimAddress();
  const amountStr = amount.toString();

  try {
    if (method === 'godwoken') {
      if (!provider) {
        throw new Error('Godwoken provider not available');
      }
      return await godwokenTransferCKB(provider, reclaimAddress, amountStr);
    } else {
      // Use MetaMask signing with CCC EIP-6963 for CKB transfer
      return await transferCKBWithMetaMask(userAddress, reclaimAddress, amountStr, options);
    }
  } catch (error) {
    console.error(`Failed to transfer CKB via ${method}:`, error);
    throw new Error(`Transfer failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}