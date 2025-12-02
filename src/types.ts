export interface BoxSize {
  Deep: number;
  Width: number;
  High: number;
  TotalCount: number;
  FreeCount: number;
}

export interface IPostBox {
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
