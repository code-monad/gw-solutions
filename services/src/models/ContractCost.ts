import { pool } from '../database/connection';
import { ContractCost, UpdateContractCostDto } from '../types';

export class ContractCostModel {
  static async getAll(): Promise<ContractCost[]> {
    const query = `
      SELECT * FROM contract_costs
      ORDER BY contract_name ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  static async getByAddress(contractAddress: string): Promise<ContractCost | null> {
    const query = `
      SELECT * FROM contract_costs
      WHERE contract_address = $1
    `;
    const result = await pool.query(query, [contractAddress]);
    return result.rows[0] || null;
  }

  static async getEnabled(): Promise<ContractCost[]> {
    const query = `
      SELECT * FROM contract_costs
      WHERE is_enabled = true
      ORDER BY contract_name ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  static async create(contractCost: Omit<ContractCost, 'id' | 'created_at' | 'updated_at'>): Promise<ContractCost> {
    const query = `
      INSERT INTO contract_costs (contract_address, contract_name, contract_symbol, cost_per_nft_ckb, is_enabled)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [
      contractCost.contract_address,
      contractCost.contract_name,
      contractCost.contract_symbol,
      contractCost.cost_per_nft_ckb,
      contractCost.is_enabled
    ];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async update(contractAddress: string, updates: UpdateContractCostDto): Promise<ContractCost | null> {
    const setParts: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (updates.cost_per_nft_ckb !== undefined) {
      setParts.push(`cost_per_nft_ckb = $${paramCount++}`);
      values.push(updates.cost_per_nft_ckb);
    }

    if (updates.is_enabled !== undefined) {
      setParts.push(`is_enabled = $${paramCount++}`);
      values.push(updates.is_enabled);
    }

    if (setParts.length === 0) {
      return await this.getByAddress(contractAddress);
    }

    setParts.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(contractAddress);

    const query = `
      UPDATE contract_costs
      SET ${setParts.join(', ')}
      WHERE contract_address = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }

  static async delete(contractAddress: string): Promise<boolean> {
    const query = `
      DELETE FROM contract_costs
      WHERE contract_address = $1
    `;
    const result = await pool.query(query, [contractAddress]);
    return (result.rowCount ?? 0) > 0;
  }

  static async calculateCost(contractAddress: string, nftCount: number): Promise<number> {
    const contractCost = await this.getByAddress(contractAddress);
    if (!contractCost || !contractCost.is_enabled) {
      throw new Error(`Contract ${contractAddress} not found or not enabled for reclaim`);
    }
    return contractCost.cost_per_nft_ckb * nftCount;
  }
}