#!/bin/bash
# update-data.sh - Run crawler and update data branch
# Run this monthly to update location data

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

DATE=$(date +%Y-%m-%d)

echo -e "${GREEN}🚀 Updating iBox box data...${NC}"
echo -e "${YELLOW}Date: ${DATE}${NC}"
echo ""

# Check if worktree exists
if [ ! -d "ibox-easymap-databranch" ]; then
    echo -e "${RED}❌ Worktree not found.${NC}"
    echo -e "${YELLOW}Run 'bash scripts/setup-databranch.sh' first.${NC}"
    exit 1
fi

# Run the crawler straight into the worktree (it validates before writing)
echo -e "${GREEN}📍 Running crawler...${NC}"
bun run crawler.ts ibox-easymap-databranch

# Commit the data
echo -e "${GREEN}📝 Committing data...${NC}"
cd ibox-easymap-databranch
git add ibox-boxes.json ibox-summary.json
if git diff --cached --quiet; then
    echo -e "${YELLOW}No changes to commit.${NC}"
else
    git commit -m "Update iBox box data - ${DATE}"
fi
cd ..

# Dump data for development
echo -e "${GREEN}📋 Dumping data to public folder...${NC}"
bash scripts/dump-data.sh

echo ""
echo -e "${GREEN}✅ Data updated successfully!${NC}"
echo ""
echo "Don't forget to push the data branch:"
echo "  cd ibox-easymap-databranch && git push origin data"
