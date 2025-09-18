import { Router, Request, Response } from 'express';
import Joi from 'joi';
import { ContractCostModel } from '../models/ContractCost';
import { UpdateContractCostDto } from '../types';

const router = Router();

// Validation schemas
const contractCostSchema = Joi.object({
  contract_address: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required(),
  contract_name: Joi.string().min(1).max(255).required(),
  contract_symbol: Joi.string().min(1).max(50).required(),
  cost_per_nft_ckb: Joi.number().positive().required(),
  is_enabled: Joi.boolean().default(true)
});

const updateCostSchema = Joi.object({
  cost_per_nft_ckb: Joi.number().positive(),
  is_enabled: Joi.boolean()
}).min(1);

// GET /api/contract-costs - Get all contract costs
router.get('/', async (req: Request, res: Response) => {
  try {
    const contractCosts = await ContractCostModel.getAll();
    res.json({
      success: true,
      data: contractCosts
    });
  } catch (error) {
    console.error('Error fetching contract costs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch contract costs'
    });
  }
});

// GET /api/contract-costs/enabled - Get only enabled contract costs
router.get('/enabled', async (req: Request, res: Response) => {
  try {
    const contractCosts = await ContractCostModel.getEnabled();
    res.json({
      success: true,
      data: contractCosts
    });
  } catch (error) {
    console.error('Error fetching enabled contract costs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch enabled contract costs'
    });
  }
});

// GET /api/contract-costs/:address - Get contract cost by address
router.get('/:address', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid contract address format'
      });
    }

    const contractCost = await ContractCostModel.getByAddress(address);

    if (!contractCost) {
      return res.status(404).json({
        success: false,
        error: 'Contract cost not found'
      });
    }

    res.json({
      success: true,
      data: contractCost
    });
  } catch (error) {
    console.error('Error fetching contract cost:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch contract cost'
    });
  }
});

// POST /api/contract-costs - Create new contract cost
router.post('/', async (req: Request, res: Response) => {
  try {
    const { error, value } = contractCostSchema.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }

    // Check if contract already exists
    const existing = await ContractCostModel.getByAddress(value.contract_address);
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'Contract cost already exists'
      });
    }

    const contractCost = await ContractCostModel.create(value);

    res.status(201).json({
      success: true,
      data: contractCost
    });
  } catch (error) {
    console.error('Error creating contract cost:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create contract cost'
    });
  }
});

// PUT /api/contract-costs/:address - Update contract cost
router.put('/:address', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid contract address format'
      });
    }

    const { error, value } = updateCostSchema.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }

    const contractCost = await ContractCostModel.update(address, value as UpdateContractCostDto);

    if (!contractCost) {
      return res.status(404).json({
        success: false,
        error: 'Contract cost not found'
      });
    }

    res.json({
      success: true,
      data: contractCost
    });
  } catch (error) {
    console.error('Error updating contract cost:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update contract cost'
    });
  }
});

// DELETE /api/contract-costs/:address - Delete contract cost
router.delete('/:address', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid contract address format'
      });
    }

    const deleted = await ContractCostModel.delete(address);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Contract cost not found'
      });
    }

    res.json({
      success: true,
      message: 'Contract cost deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting contract cost:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete contract cost'
    });
  }
});

// POST /api/contract-costs/:address/calculate - Calculate cost for NFTs
router.post('/:address/calculate', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    const { nft_count } = req.body;

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid contract address format'
      });
    }

    // Validate nft_count
    if (!Number.isInteger(nft_count) || nft_count <= 0) {
      return res.status(400).json({
        success: false,
        error: 'nft_count must be a positive integer'
      });
    }

    const totalCost = await ContractCostModel.calculateCost(address, nft_count);

    res.json({
      success: true,
      data: {
        contract_address: address,
        nft_count,
        cost_per_nft_ckb: totalCost / nft_count,
        total_cost_ckb: totalCost
      }
    });
  } catch (error) {
    console.error('Error calculating cost:', error);

    if (error instanceof Error && error.message.includes('not found or not enabled')) {
      return res.status(404).json({
        success: false,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to calculate cost'
    });
  }
});

export default router;