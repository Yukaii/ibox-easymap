#!/bin/bash
# setup-databranch.sh - Setup orphan data branch and worktree
# Run this once to initialize the data branch

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🔧 Setting up iPost EasyMap data branch...${NC}"

# Check if data branch already exists
if git show-ref --verify --quiet refs/heads/data; then
    echo -e "${YELLOW}⚠️  Data branch already exists.${NC}"
else
    echo -e "${GREEN}📝 Creating orphan data branch...${NC}"
    
    # Create orphan branch
    git checkout --orphan data
    git rm -rf . 2>/dev/null || true
    git clean -fd
    
    # Create initial commit with README
    echo "# iPost EasyMap Data Branch

This branch contains the iPost box location data for the iPost EasyMap application.

## Files

- \`ipost-boxes.json\` - All iPost box locations in Taiwan
- \`ipost-summary.json\` - Summary statistics

## Update Schedule

Data is updated monthly by running the crawler:

\`\`\`bash
bun run crawler.ts
\`\`\`

## Usage

From the main branch, run:

\`\`\`bash
bash scripts/dump-data.sh
\`\`\`

This will copy the data to \`public/ipost-boxes.json\` for the application to use.
" > README.md
    
    git add README.md
    git commit -m "Initial data branch setup"
    
    # Switch back to main
    git checkout main
    
    echo -e "${GREEN}✅ Orphan data branch created.${NC}"
fi

# Setup worktree
if [ -d "ipost-easymap-databranch" ]; then
    echo -e "${YELLOW}⚠️  Worktree already exists at ipost-easymap-databranch${NC}"
else
    echo -e "${GREEN}📁 Adding worktree...${NC}"
    git worktree add ipost-easymap-databranch data
    echo -e "${GREEN}✅ Worktree added at ipost-easymap-databranch${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Setup complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Run the crawler to generate data:"
echo "   bun run crawler.ts"
echo ""
echo "2. Move the data to the data branch:"
echo "   mv ipost-boxes.json ipost-easymap-databranch/"
echo "   mv ipost-summary.json ipost-easymap-databranch/"
echo ""
echo "3. Commit the data:"
echo "   cd ipost-easymap-databranch"
echo "   git add ."
echo "   git commit -m \"Update iPost box data - \$(date +%Y-%m-%d)\""
echo "   cd .."
echo ""
echo "4. Dump data for development:"
echo "   bash scripts/dump-data.sh"
