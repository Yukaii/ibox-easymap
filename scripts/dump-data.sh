#!/bin/bash
# dump-data.sh - Dump data from data branch to public folder
# Works with both local worktree and GitHub Actions

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}📦 Dumping iBox box data...${NC}"

# Check if we're in GitHub Actions (data branch already checked out to a different path)
# or if we have a local worktree
if [ -d "ibox-easymap-databranch" ]; then
    # Local development with worktree
    echo -e "${GREEN}📋 Copying from worktree...${NC}"
    # Try new filename first, fall back to old filename for migration
    if [ -f "ibox-easymap-databranch/ibox-boxes.json" ]; then
        cp ibox-easymap-databranch/ibox-boxes.json public/ibox-boxes.json
    elif [ -f "ibox-easymap-databranch/ipost-boxes.json" ]; then
        echo -e "${YELLOW}⚠️  Using legacy filename (ipost-boxes.json)${NC}"
        cp ibox-easymap-databranch/ipost-boxes.json public/ibox-boxes.json
    else
        echo -e "${RED}❌ No data file found in worktree${NC}"
        exit 1
    fi
elif git show-ref --verify --quiet refs/heads/data; then
    # GitHub Actions or data branch exists locally
    echo -e "${GREEN}📋 Copying from data branch...${NC}"
    # Try new filename first, fall back to old filename for migration
    if git show data:ibox-boxes.json > /dev/null 2>&1; then
        git show data:ibox-boxes.json > public/ibox-boxes.json
    elif git show data:ipost-boxes.json > /dev/null 2>&1; then
        echo -e "${YELLOW}⚠️  Using legacy filename (ipost-boxes.json)${NC}"
        git show data:ipost-boxes.json > public/ibox-boxes.json
    else
        echo -e "${RED}❌ No data file found in data branch${NC}"
        exit 1
    fi
else
    echo -e "${RED}❌ No data source found.${NC}"
    echo -e "${YELLOW}Either:"
    echo -e "  1. Run 'bash scripts/setup-databranch.sh' to create the worktree"
    echo -e "  2. Or run 'git fetch origin data:data' to fetch the data branch${NC}"
    exit 1
fi

# Only the fields the app reads, one box per line (the data branch keeps the full records)
bun run scripts/data/compact-boxes.ts public/ibox-boxes.json

# The crawl summary (its lastUpdated is shown in the about dialog). Optional: the app copes without it.
if [ -d "ibox-easymap-databranch" ] && [ -f "ibox-easymap-databranch/ibox-summary.json" ]; then
    cp ibox-easymap-databranch/ibox-summary.json public/ibox-summary.json
elif git show-ref --verify --quiet refs/heads/data && git show data:ibox-summary.json > /dev/null 2>&1; then
    git show data:ibox-summary.json > public/ibox-summary.json
else
    echo -e "${YELLOW}⚠️  No ibox-summary.json found; the about dialog won't show the data date${NC}"
fi

# Show stats
RECORD_COUNT=$(jq 'length' public/ibox-boxes.json)
FILE_SIZE=$(du -h public/ibox-boxes.json | cut -f1)
echo -e "${GREEN}✅ Done!${NC}"
echo -e "  Records: $RECORD_COUNT"
echo -e "  File size: $FILE_SIZE"

# English for box names, locations and addresses (public/i18n/boxes.en.json), for non-Chinese locales
echo -e "${GREEN}🌐 Translating box data...${NC}"
bun run scripts/data/translate-boxes.ts public/ibox-boxes.json public/i18n/boxes.en.json
