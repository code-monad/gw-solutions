#!/bin/bash

echo "🚀 Starting Reclaim Backend Services..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose > /dev/null 2>&1; then
    echo "❌ docker-compose is not installed. Please install it first."
    exit 1
fi

echo "📦 Starting database services with Docker Compose..."

# Start the database services
docker-compose up -d postgres redis

echo "⏳ Waiting for services to be ready..."

# Wait for PostgreSQL to be ready
echo "🐘 Waiting for PostgreSQL..."
until docker-compose exec postgres pg_isready -U reclaim_user -d reclaim_db > /dev/null 2>&1; do
  echo "   PostgreSQL is starting..."
  sleep 2
done
echo "✅ PostgreSQL is ready!"

# Wait for Redis to be ready
echo "🔴 Waiting for Redis..."
until docker-compose exec redis redis-cli ping > /dev/null 2>&1; do
  echo "   Redis is starting..."
  sleep 1
done
echo "✅ Redis is ready!"

echo "📊 Database services are running:"
echo "   PostgreSQL: localhost:5432"
echo "   Redis: localhost:6379"
echo ""
echo "🔧 Optional management tools:"
echo "   Start pgAdmin: docker-compose --profile tools up -d pgadmin"
echo "   Start Redis Commander: docker-compose --profile tools up -d redis-commander"
echo ""
echo "📋 Database Connection Info:"
echo "   Database: reclaim_db"
echo "   Username: reclaim_user"
echo "   Password: reclaim_password"
echo ""

# Check if npm dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing Node.js dependencies..."
    npm install
fi

echo "🎯 Now you can start the backend API server:"
echo "   npm run dev"
echo ""
echo "🛑 To stop services:"
echo "   docker-compose down"