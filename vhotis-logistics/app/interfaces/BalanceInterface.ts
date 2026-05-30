export interface BalanceDataItem {
  id: string;
  time: string;
  amount: number;
  type: string;
}

export default interface BalanceInterface {
  balance: number;
  date: string;
}
