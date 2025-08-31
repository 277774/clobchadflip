
import { useState, useEffect } from 'react';

export const useMarketData = (initialPrice: number, historyLength = 100) => {
  const [price, setPrice] = useState(initialPrice);
  const [priceHistory, setPriceHistory] = useState<number[]>([initialPrice]);
  const [change24h, setChange24h] = useState(0.01);
  const [volume24h, setVolume24h] = useState(45060000000);

  useEffect(() => {
    const interval = setInterval(() => {
      // Update price
      setPrice(prevPrice => {
        const changePercent = (Math.random() - 0.5) * 0.0005; // Small random fluctuation
        const newPrice = prevPrice * (1 + changePercent);
        setPriceHistory(prevHistory => {
            const newHistory = [...prevHistory, newPrice];
            if (newHistory.length > historyLength) {
                return newHistory.slice(newHistory.length - historyLength);
            }
            return newHistory;
        });
        return newPrice;
      });
      
      // Update 24h change
      setChange24h(prevChange => {
          const fluctuation = (Math.random() - 0.5) * 0.005;
          const newChange = prevChange + fluctuation;
          // Clamp the value to a reasonable range
          return Math.max(-5, Math.min(5, newChange));
      });

      // Update 24h volume
      setVolume24h(prevVolume => {
          const fluctuation = (Math.random() - 0.5) * 10000000;
          return prevVolume + fluctuation;
      });

    }, 1500); // Slower, more realistic interval for market data

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyLength]);

  return { price, priceHistory, change24h, volume24h };
};