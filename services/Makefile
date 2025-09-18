# Reclaim Backend Services Makefile

.PHONY: help start stop restart logs clean install dev build test tools

# Default target
help: ## Show this help message
	@echo "📋 Reclaim Backend Services Commands:"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "   \033[36m%-15s\033[0m %s\n", $$1, $$2}'
	@echo ""

start: ## Start database services and setup
	@./start.sh

stop: ## Stop all services
	@echo "🛑 Stopping all services..."
	@docker-compose down

restart: ## Restart all services
	@echo "🔄 Restarting services..."
	@docker-compose down
	@docker-compose up -d postgres redis

logs: ## View logs from all services
	@docker-compose logs -f

logs-postgres: ## View PostgreSQL logs
	@docker-compose logs -f postgres

logs-redis: ## View Redis logs
	@docker-compose logs -f redis

clean: ## Stop services and remove volumes (WARNING: deletes all data)
	@echo "⚠️  This will delete all database data. Are you sure? [y/N]" && read ans && [ $${ans:-N} = y ]
	@docker-compose down -v
	@docker system prune -f

install: ## Install Node.js dependencies
	@echo "📦 Installing Node.js dependencies..."
	@npm install

dev: ## Start the API server in development mode
	@echo "🚀 Starting API server in development mode..."
	@npm run dev

build: ## Build the API server for production
	@echo "🔨 Building API server..."
	@npm run build

test: ## Run tests
	@echo "🧪 Running tests..."
	@npm test

tools: ## Start management tools (pgAdmin + Redis Commander)
	@echo "🔧 Starting management tools..."
	@docker-compose --profile tools up -d pgadmin redis-commander
	@echo ""
	@echo "🌐 Management URLs:"
	@echo "   pgAdmin: http://localhost:8080 (admin@example.com / admin)"
	@echo "   Redis Commander: http://localhost:8081"

status: ## Check service status
	@echo "📊 Service Status:"
	@docker-compose ps
	@echo ""
	@echo "🔍 Health Checks:"
	@docker-compose exec postgres pg_isready -U reclaim_user -d reclaim_db || echo "❌ PostgreSQL not ready"
	@docker-compose exec redis redis-cli ping || echo "❌ Redis not ready"

reset-db: ## Reset database (WARNING: deletes all data)
	@echo "⚠️  This will reset the database. Are you sure? [y/N]" && read ans && [ $${ans:-N} = y ]
	@docker-compose exec postgres psql -U reclaim_user -d reclaim_db -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
	@docker-compose exec postgres psql -U reclaim_user -d reclaim_db -f /docker-entrypoint-initdb.d/01-schema.sql

seed-data: ## Add sample contract data
	@echo "🌱 Seeding sample data..."
	@docker-compose exec postgres psql -U reclaim_user -d reclaim_db -c "INSERT INTO contract_costs (contract_address, contract_name, contract_symbol, cost_per_nft_ckb) VALUES ('0xabd318eec719a1b38d4eafda0b7465ab16eb1641', 'Nervape', 'NERVAPE', 100.0) ON CONFLICT (contract_address) DO NOTHING;"
	@echo "✅ Sample data added"