import React, { useState, useEffect } from 'react';
import { Bet } from '../types';
// FIX: The hook is named `useMarketData`, not `useBtcPrice`. Correcting the import and usage below.
import { useMarketData } from '../hooks/useBtcPrice';
import { AreaChart, Area, YAxis, ResponsiveContainer, ReferenceLine, XAxis } from 'recharts';

interface ActiveBetProps {
  bet: Bet;
  onBetResolved: (won: boolean, payout: number) => void;
}

const InfoBox: React.FC<{ label: string; value: React.ReactNode; className?: string }> = ({ label, value, className }) => (
  <div className={`bg-surface/80 backdrop-blur-md p-4 rounded-lg border border-border text-center shadow-2xl shadow-black/30 ${className}`}>
    <p className="text-xs text-secondary uppercase tracking-wider">{label}</p>
    <div className="text-3xl font-bold mt-1 font-mono tabular-nums text-primary">{value}</div>
  </div>
);

const ActiveBet: React.FC<ActiveBetProps> = ({ bet, onBetResolved }) => {
  const [countdown, setCountdown] = useState<number>(bet.duration);
  const { price } = useMarketData(bet.entryPrice); 
  const [priceHistory, setPriceHistory] = useState<{ time: number, price: number }[]>([{time: 0, price: bet.entryPrice}]);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          const finalPrice = price; 
          const won = bet.direction === 'UP' ? finalPrice > bet.entryPrice : finalPrice < bet.entryPrice;
          const payout = won ? bet.amount * bet.leverage * 0.95 : 0;
          onBetResolved(won, payout);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  useEffect(() => {
    setPriceHistory(prev => [...prev.slice(-200), { time: bet.duration - countdown, price: price }]);
  }, [price, countdown, bet.duration]);

  const formatTime = (seconds: number) => `00:${seconds.toString().padStart(2, '0')}`;
  const domainPadding = (Math.abs(price - bet.entryPrice)) * 1.5 || Math.abs(bet.entryPrice * 0.0001);
  const priceColor = price >= bet.entryPrice ? 'text-brand' : 'text-red-500';

  return (
    <div className="space-y-4 relative">
        <div className="w-full h-[70vh] bg-black/30 border border-border rounded-lg p-4 relative overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={priceHistory} margin={{ top: 20, right: 30, left: 30, bottom: 20 }}>
                    <defs>
                        <linearGradient id="activeChartGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--brand-color)" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="var(--brand-color)" stopOpacity={0}/>
                        </linearGradient>
                         <filter id="chartGlow" x="-50%" y="-50%" width="200%" height="200%">
                          <feGaussianBlur stdDeviation="5" result="coloredBlur" />
                          <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                    </defs>
                    <YAxis 
                        domain={[bet.entryPrice - domainPadding, bet.entryPrice + domainPadding]} 
                        orientation="right" 
                        stroke="var(--secondary)" 
                        axisLine={false} 
                        tickLine={false} 
                        tickFormatter={(value) => `$${Number(value).toFixed(2)}`}
                    />
                    <XAxis dataKey="time" hide />
                    <ReferenceLine 
                      y={bet.entryPrice} 
                      stroke="white" 
                      strokeOpacity={0.3}
                      strokeDasharray="4 4" 
                      strokeWidth={2}
                      label={{ value: 'ENTRY', position: 'insideTopLeft', fill: 'white', opacity: 0.3, fontSize: 12 }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="price" 
                      stroke="var(--brand-color)" 
                      strokeWidth={3} 
                      fill="url(#activeChartGradient)" 
                      dot={false} 
                      isAnimationActive={false}
                      filter="url(#chartGlow)"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
        <div className="absolute top-8 left-8 right-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            <InfoBox label="Countdown" value={formatTime(countdown)} />
            <InfoBox label="Bet Size" value={`${bet.amount} CHAD`} />
            <InfoBox label="Entry Price" value={`$${bet.entryPrice.toFixed(2)}`} />
            <InfoBox label="Current Price" value={<span className={priceColor}>${price.toFixed(2)}</span>} />
        </div>
    </div>
  );
};

export default ActiveBet;
