# Backend Services

Backend API service for managing NFT reclaim workflow costs and requests.

## Overview

This service provides REST APIs for:
- Contract cost management for NFT reclaim operations
- Individual and batch reclaim request processing
- User transaction tracking and status management
- PostgreSQL data persistence with optional Redis caching

## Prerequisites

- Docker and Docker Compose
- Node.js 18 or higher

## Quick Start

### 1. Start Database Services
```bash
cd services
docker-compose up -d postgres redis
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Start API Server
```bash
npm run dev
```

The API server will be available at `http://localhost:3001`

### 4. Verify Setup
```bash
curl http://localhost:3001/health
```

## Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Run linting
npm run test         # Run tests
```

## Docker Commands

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f

# Restart services
docker-compose restart
```

## Environment Configuration

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Required environment variables:
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string (optional)
- `PORT`: API server port (default: 3001)

## Manual Database Setup

If not using Docker:

1. Create PostgreSQL database:
```sql
CREATE DATABASE reclaim_db;
```

2. Run the schema:
```bash
psql -d reclaim_db -f src/database/schema.sql
```

## API Reference

### Health Check
- `GET /health` - Service health status

### Contract Costs
- `GET /api/contract-costs` - List all contract costs
- `GET /api/contract-costs/enabled` - List enabled contracts only
- `GET /api/contract-costs/:address` - Get contract cost details
- `POST /api/contract-costs` - Create contract cost configuration
- `PUT /api/contract-costs/:address` - Update contract cost
- `DELETE /api/contract-costs/:address` - Remove contract cost
- `POST /api/contract-costs/:address/calculate` - Calculate total cost for quantity

### Individual Reclaim Requests
- `GET /api/reclaim/requests/:userAddress` - Get user's reclaim requests
- `GET /api/reclaim/requests/:userAddress/pending` - Get pending requests only
- `POST /api/reclaim/requests` - Create new reclaim request
- `PUT /api/reclaim/requests/:id/status` - Update request status
- `DELETE /api/reclaim/requests/:id` - Delete reclaim request

### Batch Operations
- `GET /api/reclaim/batches/:userAddress` - Get user's batch operations
- `GET /api/reclaim/batches/details/:id` - Get batch details with NFT items
- `POST /api/reclaim/batches` - Create batch reclaim operation
- `PUT /api/reclaim/batches/:id/status` - Update batch status

### Request/Response Format

All endpoints return JSON responses with the following structure:
```json
{
  "success": boolean,
  "data": object | array,
  "error": string
}
```

### Status Values
- `pending` - Request created, awaiting payment
- `processing` - Payment received, reclaim in progress
- `completed` - Reclaim operation completed successfully
- `failed` - Reclaim operation failed

## Database Schema

### Tables
- `contract_costs` - NFT contract reclaim cost configuration
- `reclaim_requests` - Individual NFT reclaim requests
- `reclaim_batches` - Batch reclaim operations
- `batch_nft_items` - Junction table linking NFTs to batches

### Key Relationships
- Reclaim requests belong to users (by address)
- Batch operations contain multiple reclaim requests
- Contract costs define pricing per NFT contract