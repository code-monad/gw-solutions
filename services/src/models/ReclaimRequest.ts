import { pool } from '../database/connection';
import { ReclaimRequest, ReclaimBatch, CreateReclaimRequestDto, CreateBatchReclaimDto } from '../types';
import { ContractCostModel } from './ContractCost';

export class ReclaimRequestModel {
  static async getByUser(userAddress: string): Promise<ReclaimRequest[]> {
    const query = `
      SELECT * FROM reclaim_requests
      WHERE user_address = $1
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query, [userAddress]);
    return result.rows;
  }

  static async getById(id: number): Promise<ReclaimRequest | null> {
    const query = `
      SELECT * FROM reclaim_requests
      WHERE id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async create(request: CreateReclaimRequestDto): Promise<ReclaimRequest> {
    // Calculate cost for this NFT
    const cost = await ContractCostModel.calculateCost(request.contract_address, 1);

    const query = `
      INSERT INTO reclaim_requests (user_address, contract_address, token_id, cost_ckb)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_address, contract_address, token_id)
      DO UPDATE SET
        status = 'pending',
        cost_ckb = $4,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    const values = [request.user_address, request.contract_address, request.token_id, cost];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async updateStatus(id: number, status: ReclaimRequest['status'], transactionHash?: string): Promise<ReclaimRequest | null> {
    const query = `
      UPDATE reclaim_requests
      SET status = $1, transaction_hash = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *
    `;
    const result = await pool.query(query, [status, transactionHash, id]);
    return result.rows[0] || null;
  }

  static async delete(id: number): Promise<boolean> {
    const query = `
      DELETE FROM reclaim_requests
      WHERE id = $1
    `;
    const result = await pool.query(query, [id]);
    return (result.rowCount ?? 0) > 0;
  }

  static async getPendingByUser(userAddress: string): Promise<ReclaimRequest[]> {
    const query = `
      SELECT * FROM reclaim_requests
      WHERE user_address = $1 AND status = 'pending'
      ORDER BY created_at ASC
    `;
    const result = await pool.query(query, [userAddress]);
    return result.rows;
  }
}

export class ReclaimBatchModel {
  static async create(batchData: CreateBatchReclaimDto): Promise<{ batch: ReclaimBatch; requests: ReclaimRequest[] }> {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Calculate total cost
      let totalCost = 0;
      const requests: ReclaimRequest[] = [];

      for (const nftRequest of batchData.nft_requests) {
        const cost = await ContractCostModel.calculateCost(nftRequest.contract_address, 1);
        totalCost += cost;

        // Create individual reclaim request
        const requestResult = await client.query(`
          INSERT INTO reclaim_requests (user_address, contract_address, token_id, cost_ckb)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (user_address, contract_address, token_id)
          DO UPDATE SET
            status = 'pending',
            cost_ckb = $4,
            updated_at = CURRENT_TIMESTAMP
          RETURNING *
        `, [batchData.user_address, nftRequest.contract_address, nftRequest.token_id, cost]);

        requests.push(requestResult.rows[0]);
      }

      // Create batch
      const batchResult = await client.query(`
        INSERT INTO reclaim_batches (user_address, total_cost_ckb, nft_count)
        VALUES ($1, $2, $3)
        RETURNING *
      `, [batchData.user_address, totalCost, batchData.nft_requests.length]);

      const batch = batchResult.rows[0];

      // Link requests to batch
      for (const request of requests) {
        await client.query(`
          INSERT INTO batch_nft_items (batch_id, reclaim_request_id)
          VALUES ($1, $2)
        `, [batch.id, request.id]);
      }

      await client.query('COMMIT');
      return { batch, requests };

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async getByUser(userAddress: string): Promise<ReclaimBatch[]> {
    const query = `
      SELECT * FROM reclaim_batches
      WHERE user_address = $1
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query, [userAddress]);
    return result.rows;
  }

  static async getById(id: number): Promise<ReclaimBatch | null> {
    const query = `
      SELECT * FROM reclaim_batches
      WHERE id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async updateStatus(id: number, status: ReclaimBatch['status'], transactionHash?: string): Promise<ReclaimBatch | null> {
    const query = `
      UPDATE reclaim_batches
      SET status = $1, transaction_hash = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *
    `;
    const result = await pool.query(query, [status, transactionHash, id]);
    return result.rows[0] || null;
  }

  static async getBatchRequests(batchId: number): Promise<ReclaimRequest[]> {
    const query = `
      SELECT rr.* FROM reclaim_requests rr
      JOIN batch_nft_items bni ON rr.id = bni.reclaim_request_id
      WHERE bni.batch_id = $1
      ORDER BY rr.created_at ASC
    `;
    const result = await pool.query(query, [batchId]);
    return result.rows;
  }
}