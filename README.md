# iPost EasyMap Data Branch

This branch contains the iPost box location data for the iPost EasyMap application.

## Files

- `ipost-boxes.json` - All iPost box locations in Taiwan (2,278 locations)
- `ipost-summary.json` - Summary statistics

## Data Schema

Each box location contains:
- `ADMId` - Unique identifier
- `ADMName` - Box name
- `ADMLocation` - Location description
- `country` / `city` - County and city
- `AllAddress` - Full address
- `Longitude` / `Latitude` - Coordinates
- `iBoxGeneration` - Box generation (1, 2, or 3)
- `GenerationText` - Generation description

**Note:** Availability data (`AdmssInfo`) is NOT included in this file. It is fetched at runtime for real-time accuracy.

## Update Schedule

Data is updated monthly on the 1st via GitHub Actions.

Manual update:
```bash
# From main branch
bun run crawler.ts
```

## Usage

From the main branch, run:
```bash
bun run dump-data
```

This copies the data to `public/ipost-boxes.json` for the application to use.
