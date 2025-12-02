export interface BoxSize {
  Deep: number;
  Width: number;
  High: number;
  TotalCount: number;
  FreeCount: number;
}

// Location data (static, crawled monthly)
export interface IPostBoxLocation {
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

// Full box data including availability (runtime)
export interface IPostBox extends IPostBoxLocation {
  AdmssInfo?: BoxSize[];
}

// API response for availability
export interface AvailabilityResponse {
  ADMId: string;
  AdmssInfo: BoxSize[];
}
