export type FlightSegment = {
  from: string; fromName: string; to: string; toName: string;
  departingAt: string; arrivingAt: string; durationMinutes: number;
  carrier: string; operatingCarrier: string; flightNumber: string;
};
export type FlightSlice = { from: string; fromCity: string; to: string; toCity: string; durationMinutes: number; segments: FlightSegment[] };
export type FlightCondition = { allowed: boolean; penalty: string | null } | null;
export type FlightOffer = {
  id: string; amount: number; currency: string; airline: string; airlineCode: string; logo: string | null;
  slices: FlightSlice[]; checkedBags: number; carryOnBags: number;
  refund: FlightCondition; change: FlightCondition; expiresAt: string; co2Kg: number | null;
};
export type SearchResponse = { offers: FlightOffer[]; total: number };
