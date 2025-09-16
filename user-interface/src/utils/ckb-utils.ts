import { ccc } from "@ckb-ccc/core";

export function bytesFromAnyString(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

export function formatCKBAmount(amount: string | number, decimals: number = 8): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return num.toFixed(decimals);
}

export async function getCapacity(address: string): Promise<string> {
  // This is a simplified version - you might want to implement
  // actual capacity checking using CKB indexer
  try {
    // Placeholder implementation
    return "0";
  } catch (error) {
    console.error('Error getting capacity:', error);
    return "0";
  }
}