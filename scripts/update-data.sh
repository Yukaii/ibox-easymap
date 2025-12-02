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

# Run the crawler
echo -e "${GREEN}📍 Running crawler...${NC}"
bun run crawler.ts

# Move data to worktree
echo -e "${GREEN}📁 Moving data to data branch...${NC}"
mv ibox-boxes.json ibox-easymap-databranch/
mv ibox-summary.json ibox-easymap-databranch/

# Check if migration is needed (old filenames exist)
MIGRATE=false
if [ -f "ibox-easymap-databranch/ipost-boxes.json" ]; then
    echo -e "${YELLOW}🔄 Migrating from old filenames (ipost-* -> ibox-*)${NC}"
    MIGRATE=true
fi

# Commit the data
echo -e "${GREEN}📝 Committing data...${NC}"
cd ibox-easymap-databranch

# Remove old files if they exist
if [ "$MIGRATE" = true ]; then
    git rm -f ipost-boxes.json ipost-summary.json 2>/dev/null || true
fi

git add ibox-boxes.json ibox-summary.json

if [ "$MIGRATE" = true ]; then
    git commit -m "Migrate data files: ipost-* -> ibox-* - ${DATE}" \
        -m "" \
        -m "- Renamed ipost-boxes.json to ibox-boxes.json" \
        -m "- Renamed ipost-summary.json to ibox-summary.json"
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
