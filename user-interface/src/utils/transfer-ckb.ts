import { ccc } from "@ckb-ccc/core";
import { LightGodwokenProvider, LightGodwokenV1 } from "light-godwoken";
import { BI, Indexer } from "@ckb-lumos/lumos";
import { formatUnit } from "@ckb-lumos/lumos/utils";
import { predefinedSporeConfigs } from "@spore-sdk/core";
import { helpers, config } from "@ckb-lumos/lumos";

// Configuration
const CKB_CONFIG = {
  network: process.env.REACT_APP_CKB_NETWORK || 'mainnet',
};

export const getCapacity = async (address: string): Promise<string> => {
  try {
    const indexerAddress = CKB_CONFIG.network === 'testnet'
      ? predefinedSporeConfigs.Testnet.ckbIndexerUrl
      : predefinedSporeConfigs.Mainnet.ckbIndexerUrl;

    const indexer = new Indexer(indexerAddress);
    let totalCollectCapacity = BI.from(0);

    const lockScript = helpers.parseAddress(
      address,
      {
        config: CKB_CONFIG.network === 'testnet' ? config.TESTNET : config.MAINNET
      }
    );

    const collector = indexer.collector({
      lock: lockScript,
      type: "empty"
    });

    for await (const cell of collector.collect()) {
      totalCollectCapacity = totalCollectCapacity.add(cell.cellOutput.capacity);
    }

    return formatUnit(totalCollectCapacity, 'ckb');
  } catch (error) {
    console.error('Error getting capacity:', error);
    return "0.0000";
  }
};

export const godwokenTransferCKB = async (
  provider: LightGodwokenProvider,
  toAddress: string,
  amount: string
): Promise<string> => {
  try {
    const godwoken = new LightGodwokenV1(provider);

    // Parse amount to BI with 8 decimals (shannon)
    const parseStringToBI = (value: string, decimals: number = 0): BI => {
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

    const txHash = await godwoken.l1Transfer({
      toAddress: toAddress.trim(),
      amount: parseStringToBI(amount, 8).toHexString(),
    });

    return txHash;
  } catch (error) {
    console.error('Error transferring CKB via Godwoken:', error);
    throw error;
  }
};