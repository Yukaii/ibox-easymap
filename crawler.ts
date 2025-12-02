/**
 * iPost Box Data Crawler
 * 
 * This script crawls the official Taiwan Post iPost box data
 * from https://ezpost.post.gov.tw/ibox/E_MAP/Index
 * 
 * It extracts:
 * - Box locations (longitude/latitude)
 * - Box details (name, address, ID)
 * - Availability information
 */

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

interface IPostBox {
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
  return await response.json();
}

/**
 * Fetch iPost boxes for a specific county
 */
async function getBoxesByCounty(countyName: string): Promise<IPostBox[]> {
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
  
  return await response.json();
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
async function crawlAllBoxes(): Promise<void> {
  console.log('🚀 Starting iPost box crawler...');
  
  // Get all counties
  console.log('📍 Fetching counties list...');
  const { countries } = await getCountriesAndCities();
  console.log(`✅ Found ${countries.length} counties`);
  
  const allBoxes: IPostBox[] = [];
  
  // Fetch boxes for each county
  for (let i = 0; i < countries.length; i++) {
    const county = countries[i];
    console.log(`\n[${i + 1}/${countries.length}] Fetching boxes for ${county.Text}...`);
    
    try {
      const boxes = await getBoxesByCounty(county.Value);
      console.log(`  ✅ Found ${boxes.length} boxes`);
      allBoxes.push(...boxes);
      
      // Add delay to be respectful to the server
      await delay(500);
    } catch (error) {
      console.error(`  ❌ Error fetching ${county.Text}:`, error);
    }
  }
  
  // Save to file
  console.log(`\n💾 Saving ${allBoxes.length} boxes to file...`);
  await Bun.write(
    'ipost-boxes.json',
    JSON.stringify(allBoxes, null, 2)
  );
  
  // Generate summary statistics
  const summary = {
    totalBoxes: allBoxes.length,
    byCounty: countries.map(county => ({
      county: county.Text,
      count: allBoxes.filter(box => box.country === county.Value).length,
    })),
    byGeneration: {
      gen1: allBoxes.filter(box => box.iBoxGeneration === 1).length,
      gen2: allBoxes.filter(box => box.iBoxGeneration === 2).length,
      gen3: allBoxes.filter(box => box.iBoxGeneration === 3).length,
    },
  };
  
  await Bun.write(
    'ipost-summary.json',
    JSON.stringify(summary, null, 2)
  );
  
  console.log('\n✅ Done!');
  console.log(`📊 Total boxes: ${allBoxes.length}`);
  console.log(`📁 Data saved to: ipost-boxes.json`);
  console.log(`📁 Summary saved to: ipost-summary.json`);
}

// Run the crawler
crawlAllBoxes().catch(console.error);
