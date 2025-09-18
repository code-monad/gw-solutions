import { Router, Request, Response } from 'express';
import Joi from 'joi';
import { ReclaimRequestModel, ReclaimBatchModel } from '../models/ReclaimRequest';
import { CreateReclaimRequestDto, CreateBatchReclaimDto } from '../types';

const router = Router();

// Validation schemas
const reclaimRequestSchema = Joi.object({
  user_address: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required(),
  contract_address: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required(),
  token_id: Joi.string().required()
});

const batchReclaimSchema = Joi.object({
  user_address: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required(),
  nft_requests: Joi.array().items(
    Joi.object({
      contract_address: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required(),
      token_id: Joi.string().required()
    })
  ).min(1).required()
});

const updateStatusSchema = Joi.object({
  status: Joi.string().valid('pending', 'processing', 'completed', 'failed').required(),
  transaction_hash: Joi.string().pattern(/^0x[a-fA-F0-9]{64}$/).optional()
});

// GET /api/reclaim/requests/:userAddress - Get reclaim requests for user
router.get('/requests/:userAddress', async (req: Request, res: Response) => {
  try {
    const { userAddress } = req.params;

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(userAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user address format'
      });
    }

    const requests = await ReclaimRequestModel.getByUser(userAddress);

    res.json({
      success: true,
      data: requests
    });
  } catch (error) {
    console.error('Error fetching reclaim requests:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reclaim requests'
    });
  }
});

// GET /api/reclaim/requests/:userAddress/pending - Get pending reclaim requests for user
router.get('/requests/:userAddress/pending', async (req: Request, res: Response) => {
  try {
    const { userAddress } = req.params;

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(userAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user address format'
      });
    }

    const requests = await ReclaimRequestModel.getPendingByUser(userAddress);

    res.json({
      success: true,
      data: requests
    });
  } catch (error) {
    console.error('Error fetching pending reclaim requests:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pending reclaim requests'
    });
  }
});

// POST /api/reclaim/requests - Create new reclaim request
router.post('/requests', async (req: Request, res: Response) => {
  try {
    const { error, value } = reclaimRequestSchema.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }

    const request = await ReclaimRequestModel.create(value as CreateReclaimRequestDto);

    res.status(201).json({
      success: true,
      data: request
    });
  } catch (error) {
    console.error('Error creating reclaim request:', error);

    if (error instanceof Error && error.message.includes('not found or not enabled')) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to create reclaim request'
    });
  }
});

// PUT /api/reclaim/requests/:id/status - Update reclaim request status
router.put('/requests/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const requestId = parseInt(id);

    if (isNaN(requestId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request ID'
      });
    }

    const { error, value } = updateStatusSchema.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }

    const request = await ReclaimRequestModel.updateStatus(
      requestId,
      value.status,
      value.transaction_hash
    );

    if (!request) {
      return res.status(404).json({
        success: false,
        error: 'Reclaim request not found'
      });
    }

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    console.error('Error updating reclaim request status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update reclaim request status'
    });
  }
});

// DELETE /api/reclaim/requests/:id - Delete reclaim request
router.delete('/requests/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const requestId = parseInt(id);

    if (isNaN(requestId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request ID'
      });
    }

    const deleted = await ReclaimRequestModel.delete(requestId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Reclaim request not found'
      });
    }

    res.json({
      success: true,
      message: 'Reclaim request deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting reclaim request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete reclaim request'
    });
  }
});

// GET /api/reclaim/batches/:userAddress - Get reclaim batches for user
router.get('/batches/:userAddress', async (req: Request, res: Response) => {
  try {
    const { userAddress } = req.params;

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(userAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user address format'
      });
    }

    const batches = await ReclaimBatchModel.getByUser(userAddress);

    res.json({
      success: true,
      data: batches
    });
  } catch (error) {
    console.error('Error fetching reclaim batches:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reclaim batches'
    });
  }
});

// GET /api/reclaim/batches/details/:id - Get batch details with NFT items
router.get('/batches/details/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const batchId = parseInt(id);

    if (isNaN(batchId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid batch ID'
      });
    }

    const batch = await ReclaimBatchModel.getById(batchId);

    if (!batch) {
      return res.status(404).json({
        success: false,
        error: 'Batch not found'
      });
    }

    const requests = await ReclaimBatchModel.getBatchRequests(batchId);

    res.json({
      success: true,
      data: {
        batch,
        requests
      }
    });
  } catch (error) {
    console.error('Error fetching batch details:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch batch details'
    });
  }
});

// POST /api/reclaim/batches - Create new batch reclaim
router.post('/batches', async (req: Request, res: Response) => {
  try {
    const { error, value } = batchReclaimSchema.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }

    const result = await ReclaimBatchModel.create(value as CreateBatchReclaimDto);

    res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error creating batch reclaim:', error);

    if (error instanceof Error && error.message.includes('not found or not enabled')) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to create batch reclaim'
    });
  }
});

// PUT /api/reclaim/batches/:id/status - Update batch status
router.put('/batches/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const batchId = parseInt(id);

    if (isNaN(batchId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid batch ID'
      });
    }

    const { error, value } = updateStatusSchema.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }

    const batch = await ReclaimBatchModel.updateStatus(
      batchId,
      value.status,
      value.transaction_hash
    );

    if (!batch) {
      return res.status(404).json({
        success: false,
        error: 'Batch not found'
      });
    }

    res.json({
      success: true,
      data: batch
    });
  } catch (error) {
    console.error('Error updating batch status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update batch status'
    });
  }
});

export default router;