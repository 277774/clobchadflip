import React, { useState, useCallback } from 'react';
import { Bet, AppState } from './types';
import Header from './components/Header';
import MarketOverview from './components/MarketOverview';
import BettingForm from './components/BettingForm';
import ActiveBet from './components/ActiveBet';
import BetResult from './components/BetResult';
import { useMarketData } from './hooks/useBtcPrice';

export default function App() {
  const [appState, setAppState] = useState<AppState>('FORM');
  const [activeBet, setActiveBet] = useState<Bet | null>(null);
  const [betResult, setBetResult] = useState<{ won: boolean; payout: number; amount: number } | null>(null);
  const { price, priceHistory, change24h, volume24h } = useMarketData(108440.00);

  const handlePlaceBet = useCallback((bet: Bet) => {
    setActiveBet(bet);
    setAppState('ACTIVE');
  }, []);

  const handleBetResolved = useCallback((won: boolean, payout: number) => {
    if (activeBet) {
      setBetResult({ won, payout, amount: activeBet.amount });
      setAppState('RESULT');
    }
  }, [activeBet]);

  const handlePlayAgain = useCallback(() => {
    setActiveBet(null);
    setBetResult(null);
    setAppState('FORM');
  }, []);
  
  return (
    <div className="min-h-screen bg-background text-primary selection:bg-brand selection:text-black">
      <Header />
      <main className="container mx-auto px-4 py-8 relative">
        <div className={`transition-opacity duration-500 ${appState === 'FORM' ? 'opacity-100' : 'opacity-0 pointer-events-none absolute w-full'}`}>
            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
              <div className="lg:col-span-1 animate-fade-in-up" style={{animationDelay: '100ms'}}>
                <MarketOverview 
                  btcPrice={price} 
                  priceHistory={priceHistory}
                  change24h={change24h}
                  volume24h={volume24h}
                />
              </div>
              <div className="lg:col-span-1 animate-fade-in-up" style={{animationDelay: '200ms'}}>
                 <BettingForm onPlaceBet={handlePlaceBet} currentPrice={price} />
              </div>
            </div>
        </div>
        
        {appState === 'ACTIVE' && activeBet && 
          <div className="animate-fade-in">
            <ActiveBet bet={activeBet} onBetResolved={handleBetResolved} />
          </div>
        }
        
        {appState === 'RESULT' && betResult && 
          <div className="animate-fade-in">
            <BetResult won={betResult.won} payout={betResult.payout} amount={betResult.amount} onPlayAgain={handlePlayAgain} />
          </div>
        }
      </main>
    </div>
  );
}