export interface StockApiItem {
  id: number;
  name: string;
  price_gross: number;
  price_net: number;
  shares: number;
}

export interface StockApiResponse {
  data: StockApiItem[];
  success: boolean;
}

export interface StockPriceUpdate {
  id: number;
  name: string;
  shares: number;
  price_net: number;
}

export interface WsMessage {
  type: 'price_update';
  data: StockPriceUpdate[];
}

export interface StockRow {
  id: number;
  name: string;
  shares: number;
  grossValue: number;
  netValue: number;
}
