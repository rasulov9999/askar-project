#!/bin/bash

echo "🚀 E-commerce Cart Project Setup Script"
echo "========================================"

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Функция для вывода
print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Проверка Node.js
print_step "Checking Node.js..."
if ! command -v node &> /dev/null; then
    print_warning "Node.js not found. Installing..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
else
    NODE_VERSION=$(node --version)
    print_success "Node.js is installed: $NODE_VERSION"
fi

# Проверка Git
print_step "Checking Git..."
if ! command -v git &> /dev/null; then
    print_warning "Git not found. Installing..."
    sudo apt-get install -y git
else
    GIT_VERSION=$(git --version)
    print_success "Git is installed: $GIT_VERSION"
fi

# Создание структуры проекта
print_step "Creating project structure..."

mkdir -p .claude/agents
mkdir -p .claude/skills/api-design
mkdir -p .claude/skills/react-patterns
mkdir -p .claude/skills/redis-patterns
mkdir -p .claude/skills/testing-patterns
mkdir -p .claude/skills/tdd-workflow
mkdir -p docs
mkdir -p shared/types
mkdir -p backend/src/{routes,services,middleware,redis,utils}
mkdir -p backend/__tests__/{unit,integration}
mkdir -p frontend/{components/cart,components/ui,hooks,lib,app/cart}
mkdir -p frontend/__tests__/{components,hooks}
mkdir -p e2e

print_success "Project structure created"

# Инициализация Git
print_step "Initializing Git..."
if [ ! -d .git ]; then
    git init
    print_success "Git initialized"
else
    print_success "Git already initialized"
fi

# Создание .gitignore
print_step "Creating .gitignore..."
cat > .gitignore << 'GITIGNORE'
# Dependencies
node_modules/
.pnp
.pnp.js

# Testing
coverage/
.nyc_output/

# Next.js
.next/
out/
build/
dist/

# Environment
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
*.log

# IDE
.idea/
.vscode/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Redis
dump.rdb

# Cache
.cache/
.parcel-cache/

# Temporary
.tmp/
temp/
GITIGNORE

print_success ".gitignore created"

# Создание package.json
print_step "Creating root package.json..."
cat > package.json << 'PACKAGE'
{
  "name": "ecommerce-cart",
  "version": "1.0.0",
  "description": "E-commerce cart service with AI/ML and multi-agent development",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "type-check": "tsc --noEmit",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:e2e": "playwright test"
  },
  "keywords": ["ecommerce", "cart", "redis", "ai", "ml"],
  "author": "Askar",
  "license": "MIT"
}
PACKAGE

print_success "package.json created"

# Создание README
print_step "Creating README.md..."
cat > README.md << 'README'
# E-commerce Cart Service v3.0
## Multi-Agent Architecture with AI/ML

![TDD](https://img.shields.io/badge/TDD-100%25-brightgreen)
![Claude Code](https://img.shields.io/badge/Claude_Code-Multi--Agent-blue)

## Quick Start

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env.local
# Edit .env.local with your keys

# Run development
npm run dev
```

## Project Structure

```
ecommerce-cart/
├── .claude/          # Claude Code configuration
├── backend/          # Backend services
├── frontend/         # Frontend components
├── shared/           # Shared types
└── docs/             # Documentation
```

## Tech Stack

- **Frontend:** Next.js 14, React, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes, Redis, PostgreSQL
- **AI/ML:** Claude API, Custom ML models
- **Testing:** Jest, React Testing Library, Playwright

## Development

See [QUICK_START.md](QUICK_START.md) for detailed setup instructions.

## License

MIT
README

print_success "README.md created"

echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "Next steps:"
echo "1. npm install"
echo "2. Copy .env.example to .env.local and configure"
echo "3. Start development: npm run dev"
echo ""
