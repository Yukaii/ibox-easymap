#!/bin/bash
# dump-data.sh - Dump data from data branch to public folder
# Similar to taipei-trash workflow

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}📦 Dumping iPost box data from data branch...${NC}"

# Check if worktree exists
if [ ! -d "ipost-easymap-databranch" ]; then
    echo -e "${YELLOW}⚠️  Worktree not found. Creating...${NC}"
    
    # Check if data branch exists
    if git show-ref --verify --quiet refs/heads/data; then
        git worktree add ipost-easymap-databranch data
    else
        echo -e "${RED}❌ Data branch does not exist.${NC}"
        echo -e "${YELLOW}Run 'bash scripts/setup-databranch.sh' first to create it.${NC}"
        exit 1
    fi
fi

# Copy data files
echo -e "${GREEN}📋 Copying data files...${NC}"
cp ipost-easymap-databranch/ipost-boxes.json public/ipost-boxes.json

echo -e "${GREEN}✅ Done! Data dumped to public/ipost-boxes.json${NC}"
