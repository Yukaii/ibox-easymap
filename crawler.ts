/**
 * iBox Box Data Crawler
 * 
 * This script crawls the official Taiwan Post iBox box LOCATION data
 * from https://ezpost.post.gov.tw/ibox/E_MAP/Index
 * 
 * It extracts static location data only:
 * - Box locations (longitude/latitude)
 * - Box details (name, address, ID, generation)
 * 
 * NOTE: Availability data (AdmssInfo) is NOT included.
 * It should be fetched at runtime for real-time accuracy.
 * 
 * This crawler should be run monthly to update location data.
 *
 * Usage: bun run crawler.ts [output-dir]   (default: current directory)
 * Writes <output-dir>/ibox-boxes.json and ibox-summary.json. Records with Latitude and
 * Longitude swapped are fixed; the run fails without writing anything if a county can't be
 * fetched, the count drops more than 20% versus the existing file, or any box is outside Taiwan.
 */

import { join } from 'node:path';
import { fixSwappedCoordinates, validateBoxes } from './scripts/boxData';

interface County {
  Text: string;
  Value: string;
}

interface City {
  Country: string;
  Text: string;
  Value: string;
}

interface BoxSize {
  Deep: number;
  Width: number;
  High: number;
  TotalCount: number;
  FreeCount: number;
}

interface IBoxBoxRaw {
  ADMId: string;
  ADMName: string;
  ADMLocation: string;
  ADMAlias: string;
  country: string;
  city: string;
  address: string;
  Longitude: string;
  Latitude: string;
  zip: string;
  AllAddress: string;
  iBoxGeneration: number;
  AdmssInfo: BoxSize[];
  GenerationText: string;
}

// Output type without AdmssInfo (availability fetched at runtime)
interface IBoxBoxLocation {
  ADMId: string;
  ADMName: string;
  ADMLocation: string;
  ADMAlias: string;
  country: string;
  city: string;
  address: string;
  Longitude: string;
  Latitude: string;
  zip: string;
  AllAddress: string;
  iBoxGeneration: number;
  GenerationText: string;
}

interface CountriesAndCitiesResponse {
  countries: County[];
  cities: City[];
}

const BASE_URL = 'https://ezpost.post.gov.tw/ibox/E_MAP';

/**
 * Fetch all counties and cities
 */
async function getCountriesAndCities(): Promise<CountriesAndCitiesResponse> {
  const response = await fetch(`${BASE_URL}/GetCountriesAndCities`);
  if (!response.ok) throw new Error(`GetCountriesAndCities: HTTP ${response.status}`);
  return await response.json();
}

/**
 * Fetch iBox boxes for a specific county
 */
async function getBoxesByCounty(countyName: string): Promise<IBoxBoxRaw[]> {
  const response = await fetch(`${BASE_URL}/filterMapData2`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      countryName: countyName,
      cityName: '',
      address: '',
      ADMId: '',
      Req_Origin: '',
      Req_Referer: '',
    }),
  });

  if (!response.ok) throw new Error(`filterMapData2 ${countyName}: HTTP ${response.status}`);
  return await response.json();
}

/**
 * Retry a request a few times before giving up
 */
async function withRetry<T>(label: string, fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= attempts) throw error;
      console.warn(`  ⚠️  ${label} failed (attempt ${attempt}/${attempts}), retrying...`, error);
      await delay(2000 * attempt);
    }
  }
}

/**
 * Strip AdmssInfo from box data (availability will be fetched at runtime)
 */
function stripAvailability(box: IBoxBoxRaw): IBoxBoxLocation {
  const { AdmssInfo: _availability, ...locationData } = box;
  return locationData;
}

/**
 * Add a delay to avoid overwhelming the server
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Main crawler function
 */
async function crawlAllBoxes(outDir: string): Promise<void> {
  console.log('🚀 Starting iBox box location crawler...');
  console.log('📝 Note: Only crawling location data. Availability is fetched at runtime.\n');

  const boxesPath = join(outDir, 'ibox-boxes.json');
  const summaryPath = join(outDir, 'ibox-summary.json');
  const existing = Bun.file(boxesPath);
  const previousCount = (await existing.exists()) ? ((await existing.json()) as unknown[]).length : null;

  // Get all counties
  console.log('📍 Fetching counties list...');
  const { countries } = await withRetry('counties list', getCountriesAndCities);
  console.log(`✅ Found ${countries.length} counties`);

  const allBoxes: IBoxBoxLocation[] = [];

  // Fetch boxes for each county. A failed county fails the run: publishing a partial list
  // would silently drop its boxes from the map.
  for (let i = 0; i < countries.length; i++) {
    const county = countries[i];
    console.log(`\n[${i + 1}/${countries.length}] Fetching boxes for ${county.Text}...`);

    const rawBoxes = await withRetry(county.Text, () => getBoxesByCounty(county.Value));
    const locationBoxes = rawBoxes.map(stripAvailability);
    console.log(`  ✅ Found ${locationBoxes.length} boxes`);
    allBoxes.push(...locationBoxes);

    // Add delay to be respectful to the server
    await delay(500);
  }

  // Fix records whose Latitude and Longitude are swapped at the source
  const swappedNames: string[] = [];
  for (let i = 0; i < allBoxes.length; i++) {
    const { box, swapped } = fixSwappedCoordinates(allBoxes[i]);
    if (swapped) {
      allBoxes[i] = box;
      swappedNames.push(`${box.ADMId} ${box.ADMName}`);
    }
  }
  if (swappedNames.length > 0) {
    console.log(`\n🔁 Fixed swapped latitude/longitude on ${swappedNames.length} boxes:`);
    for (const name of swappedNames) console.log(`  - ${name}`);
  }

  const errors = validateBoxes(allBoxes, previousCount);
  if (errors.length > 0) {
    console.error(`\n❌ Validation failed (${errors.length} problems); nothing was written:`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }

  // Save to file
  console.log(`\n💾 Saving ${allBoxes.length} box locations to ${boxesPath}...`);
  await Bun.write(boxesPath, JSON.stringify(allBoxes, null, 2));

  // Generate summary statistics
  const summary = {
    totalBoxes: allBoxes.length,
    lastUpdated: new Date().toISOString(),
    byCounty: countries.map(county => ({
      county: county.Text,
      count: allBoxes.filter(box => box.country === county.Value).length,
    })).filter(c => c.count > 0),
    byGeneration: {
      gen1: allBoxes.filter(box => box.iBoxGeneration === 1).length,
      gen2: allBoxes.filter(box => box.iBoxGeneration === 2).length,
      gen3: allBoxes.filter(box => box.iBoxGeneration === 3).length,
    },
  };
  
  await Bun.write(summaryPath, JSON.stringify(summary, null, 2));
  
  console.log('\n✅ Done!');
  console.log(`📊 Total boxes: ${allBoxes.length}`);
  console.log(`📁 Location data saved to: ${boxesPath}`);
  console.log(`📁 Summary saved to: ${summaryPath}`);
  console.log('\n💡 Remember: Availability (AdmssInfo) is fetched at runtime for real-time data.');
}

// Run the crawler
crawlAllBoxes(process.argv[2] ?? '.').catch((error) => {
  console.error('❌ Crawl failed:', error);
  process.exit(1);
});
