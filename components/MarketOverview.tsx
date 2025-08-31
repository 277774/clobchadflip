import React, { useEffect, useState } from 'react';
import { AreaChart, Area, ResponsiveContainer, LineChart, Line, YAxis, Tooltip } from 'recharts';
import { useAccount, useReadContract } from 'wagmi';
import { formatUnits } from 'viem';
import { CHAD_TOKEN_ADDRESS, MON_TOKEN_ADDRESS, CHADFLIP_CONTRACT_ADDRESS, erc20ABI, chadFlipContractABI } from '../constants';
import Card from './ui/Card';

interface MarketOverviewProps {
    btcPrice: number;
    priceHistory: number[];
    change24h: number;
    volume24h: number;
}

const AnimatedNumber: React.FC<{ value: number, options?: Intl.NumberFormatOptions }> = ({ value, options = {} }) => {
    const [currentValue, setCurrentValue] = useState(value);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        const animate = (startTime: number) => {
            if (signal.aborted) return;
            
            setCurrentValue(prev => {
                const diff = value - prev;
                // If the difference is negligible, snap to the final value and stop the animation.
                if (Math.abs(diff) < 0.001) {
                    return value;
                }
                // Use a smoothing factor for the animation. A larger factor means faster animation.
                const nextValue = prev + diff * 0.1;
                requestAnimationFrame(animate);
                return nextValue;
            });
        };
        
        const animationFrameId = requestAnimationFrame(animate);

        return () => {
          controller.abort();
          cancelAnimationFrame(animationFrameId);
        }
    }, [value]);

    return <span>{currentValue.toLocaleString('en-US', options)}</span>;
}


const AssetRing: React.FC<{ progress: number, color: string, glowColor: string, label: string, value: string }> = ({ progress, color, glowColor, label, value }) => {
    const radius = 32;
    const circumference = 2 * Math.PI * radius;
    const [offset, setOffset] = useState(circumference);

    useEffect(() => {
        const finalOffset = circumference - (progress / 100) * circumference;
        setOffset(finalOffset);
    }, [progress, circumference]);
    
    const glowId = `glow-${label.toLowerCase()}`;

    return (
        <div className="flex items-center space-x-4">
            <div className="relative w-20 h-20 flex-shrink-0">
                <svg className="w-full h-full" viewBox="0 0 80 80">
                    <defs>
                         <filter id={glowId}>
                            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
                            <feColorMatrix in="blur" type="matrix" values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1.8 0`} result="glow" />
                            <feComposite in="glow" in2="SourceGraphic" operator="over" />
                        </filter>
                    </defs>
                    <circle className="text-gray-800" strokeWidth="4" stroke="currentColor" fill="transparent" r={radius} cx="40" cy="40"/>
                    <circle
                        strokeWidth="4"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        stroke={color}
                        className="transform -rotate-90 origin-center transition-all duration-1000 ease-out"
                        fill="transparent"
                        r={radius}
                        cx="40"
                        cy="40"
                        style={{ filter: `url(#${glowId}) drop-shadow(0 0 5px ${glowColor})` }}
                    />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-primary text-sm font-bold">
                    <AnimatedNumber value={parseFloat(value) || 0} options={{maximumFractionDigits: 0}} />
                </div>
            </div>
            <div>
                <div className="text-sm text-secondary">{label}</div>
                <div className="font-bold text-primary font-mono"><AnimatedNumber value={parseFloat(value) || 0} options={{minimumFractionDigits: 2, maximumFractionDigits: 2}} /></div>
            </div>
        </div>
    );
};

const CustomTooltip: React.FC<any> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background/80 backdrop-blur-sm border border-border p-2 rounded-md shadow-lg">
        <p className="text-sm text-primary font-mono">{`$${payload[0].value.toFixed(2)}`}</p>
      </div>
    );
  }
  return null;
};


const MarketOverview: React.FC<MarketOverviewProps> = ({ btcPrice, priceHistory, change24h, volume24h }) => {
    const { address, isConnected } = useAccount();
    const isUp = change24h >= 0;

    const { data: chadBalanceData } = useReadContract({ abi: erc20ABI, address: CHAD_TOKEN_ADDRESS, functionName: 'balanceOf', args: [address!], query: { enabled: isConnected, refetchInterval: 5000 }});
    const { data: monBalanceData } = useReadContract({ abi: erc20ABI, address: MON_TOKEN_ADDRESS, functionName: 'balanceOf', args: [address!], query: { enabled: isConnected, refetchInterval: 5000 }});
    const { data: dailyLimitData } = useReadContract({ abi: chadFlipContractABI, address: CHADFLIP_CONTRACT_ADDRESS, functionName: 'dailyBetLimit', query: { enabled: isConnected }});
    const { data: dailyAmountData } = useReadContract({ abi: chadFlipContractABI, address: CHADFLIP_CONTRACT_ADDRESS, functionName: 'dailyBetAmount', args: [address!], query: { enabled: isConnected, refetchInterval: 5000 }});

    const chadBalance = chadBalanceData ? parseFloat(formatUnits(chadBalanceData, 18)) : 0;
    const monBalance = monBalanceData ? parseFloat(formatUnits(monBalanceData, 18)) : 0;
    const dailyLimit = dailyLimitData ? parseFloat(formatUnits(dailyLimitData, 18)) : 1000; // Default to 1000 if not fetched
    const dailyAmount = dailyAmountData ? parseFloat(formatUnits(dailyAmountData, 18)) : 0;
    
    const limitProgress = dailyLimit > 0 ? Math.min((dailyAmount / dailyLimit) * 100, 100) : 0;

    const chartData = priceHistory.map((price, index) => ({ name: index, price }));
    const minPrice = Math.min(...priceHistory);
    const maxPrice = Math.max(...priceHistory);

    return (
        <div className="space-y-6">
            <Card>
                <h2 className="text-xs font-bold text-secondary tracking-wider mb-2">MARKET OVERVIEW (BTC)</h2>
                <div className="flex justify-between items-center">
                    <div>
                        <p className={`text-2xl font-bold ${isUp ? 'text-brand' : 'text-red-500'}`}>{isUp ? '+' : ''}<AnimatedNumber value={change24h} options={{minimumFractionDigits: 2, maximumFractionDigits: 2}} />%</p>
                        <div className="text-xs text-secondary mt-1">24h Change</div>
                    </div>
                    <div className="w-24 h-10">
                         <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData.slice(-20)}>
                               <Line type="monotone" dataKey="price" stroke={isUp ? "var(--brand-color)" : "#EF4444"} strokeWidth={2} dot={false} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="mt-4">
                    <div className="text-xl font-bold text-primary">$<AnimatedNumber value={volume24h / 1_000_000_000} options={{minimumFractionDigits: 2, maximumFractionDigits: 2}}/>B</div>
                    <div className="text-xs text-secondary">24h Volume</div>
                </div>
            </Card>

            <Card className="relative">
                <h2 className="text-xs font-bold text-secondary tracking-wider">BTC PRICE</h2>
                <p className="text-3xl font-bold text-primary">$<AnimatedNumber value={btcPrice} options={{minimumFractionDigits: 2, maximumFractionDigits: 2}} /></p>
                <div className="h-40 mt-2 pr-12">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                             <defs>
                                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="var(--brand-color)" stopOpacity={0.4}/>
                                    <stop offset="95%" stopColor="var(--brand-color)" stopOpacity={0}/>
                                </linearGradient>
                                <filter id="chartGlow" x="-50%" y="-50%" width="200%" height="200%">
                                  <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                                  <feMerge>
                                    <feMergeNode in="coloredBlur" />
                                    <feMergeNode in="SourceGraphic" />
                                  </feMerge>
                                </filter>
                            </defs>
                            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--brand-color)', strokeWidth: 1, strokeDasharray: '3 3' }} />
                            <YAxis 
                                domain={[minPrice, maxPrice]} 
                                orientation="right"
                                axisLine={false}
                                tickLine={false}
                                tickCount={5}
                                stroke="var(--secondary)"
                                fontSize={12}
                                tickFormatter={(value) => `$${Number(value).toFixed(2)}`}
                            />
                            <Area
                                type="monotone"
                                dataKey="price"
                                stroke="var(--brand-color)"
                                strokeWidth={2}
                                fill="url(#priceGradient)"
                                isAnimationActive={false}
                                dot={false}
                                activeDot={{ r: 8, fill: 'var(--brand-color)', stroke: 'white', strokeWidth: 2 }}
                                filter="url(#chartGlow)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            <Card>
                 <h2 className="text-xs font-bold text-secondary tracking-wider mb-4">YOUR ASSETS</h2>
                <div className="space-y-4">
                    <AssetRing progress={100} color="var(--brand-color)" glowColor="var(--glow-color)" label="CHAD" value={chadBalance.toFixed(2)} />
                    <AssetRing progress={100} color="var(--brand-purple)" glowColor="var(--glow-purple)" label="MON" value={monBalance.toFixed(2)} />
                </div>
            </Card>
            
            <Card>
                 <h2 className="text-xs font-bold text-secondary tracking-wider mb-3">DAILY BET LIMIT</h2>
                 <div className="w-full bg-black/30 rounded-full h-3 overflow-hidden border border-border">
                    <div 
                        className="bg-brand h-full rounded-full transition-all duration-1000 ease-out animate-progress-glow" 
                        style={{ width: `${limitProgress}%`}}
                    />
                 </div>
                 <div className="flex justify-between text-xs font-mono text-secondary mt-2">
                    <span><AnimatedNumber value={dailyAmount} options={{maximumFractionDigits: 0}} /> CHAD</span>
                    <span>{dailyLimit.toLocaleString('en-US', {maximumFractionDigits: 0})} CHAD</span>
                 </div>
            </Card>
        </div>
    );
};

export default MarketOverview;