export interface BoxSize {
  Deep: number;
  Width: number;
  High: number;
  TotalCount: number;
  FreeCount: number;
}

// Location data (static, crawled monthly). The fields public/ibox-boxes.json keeps: dump-data drops
// the rest (ADMAlias, GenerationText), so list a new one in scripts/data/compactBoxes.ts too.
export interface IBoxBoxLocation {
  ADMId: string;
  ADMName: string;
  ADMLocation: string;
  country: string;
  city: string;
  address: string;
  Longitude: string;
  Latitude: string;
  zip: string;
  AllAddress: string;
  iBoxGeneration: number;
}

// Full box data including availability (runtime)
export interface IBoxBox extends IBoxBoxLocation {
  AdmssInfo?: BoxSize[];
}

// API response for availability
export interface AvailabilityResponse {
  ADMId: string;
  AdmssInfo: BoxSize[];
}
