
export type BetDirection = 'UP' | 'DOWN';
export type Leverage = 1 | 2 | 5 | 10;
export type Duration = 15 | 30 | 45 | 60;
export type QuickAmount = 25 | 50 | 100; // Represents percentage
export type AppState = 'FORM' | 'ACTIVE' | 'RESULT';

export interface Bet {
  direction: BetDirection;
  leverage: Leverage;
  duration: Duration;
  amount: number;
  entryPrice: number;
}
