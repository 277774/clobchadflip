import React from 'react';
import Card from './ui/Card';

interface BetResultProps {
  won: boolean;
  payout: number;
  amount: number;
  onPlayAgain: () => void;
}

const Particle: React.FC<{delay: number}> = ({delay}) => {
    const angle = Math.random() * 360;
    const distance = 80 + Math.random() * 100;
    const size = 6 + Math.random() * 4;
    
    // FIX: Cast style object to React.CSSProperties to allow for CSS custom properties (e.g., --tx-start) which are not in the default type definition.
    const style = {
        '--tx-start': `${Math.cos(angle * Math.PI / 180) * 10}px`,
        '--ty-start': `${Math.sin(angle * Math.PI / 180) * 10}px`,
        '--tx-end': `${Math.cos(angle * Math.PI / 180) * distance}px`,
        '--ty-end': `${Math.sin(angle * Math.PI / 180) * distance}px`,
        animationDelay: `${delay}s`,
        background: `hsl(${Math.random() * 60 + 90}, 100%, 70%)`, // Shades of green/lime
        width: `${size}px`,
        height: `${size}px`
    } as React.CSSProperties;
    return <div className="absolute left-1/2 top-1/2 rounded-full opacity-0 animate-particle-burst" style={style}></div>;
};

const BetResult: React.FC<BetResultProps> = ({ won, payout, amount, onPlayAgain }) => {
  const resultColor = won ? 'text-brand' : 'text-red-500';
  const glowStyle = won ? 'shadow-[0_0_40px_0px_var(--glow-color)]' : 'shadow-[0_0_40px_0px_rgba(239,68,68,0.5)]';
  
  return (
    <div className="relative flex items-center justify-center min-h-[70vh]">
        <Card className={`relative text-center w-full max-w-md animate-fade-in-up p-8 transition-shadow duration-500 overflow-hidden ${glowStyle}`}>
              {won && Array.from({length: 150}).map((_, i) => <Particle key={i} delay={i * 0.005} />)}
              
              <h2 className={`text-6xl font-bold ${resultColor}`} style={{ textShadow: `0 0 20px ${won ? 'var(--glow-color)' : 'rgba(239,68,68,0.5)'}` }}>
                {won ? 'YOU WON!' : 'YOU LOST'}
              </h2>
              
              <p className="mt-6 text-xl text-primary">
                {won ? `You won ` : `You lost `} 
                <span className="font-bold text-white font-mono">{won ? payout.toFixed(2) : amount.toFixed(2) } CHAD</span>.
              </p>
              <p className="mt-2 text-md text-secondary">
                {won ? "Fortune favors the bold." : "Better luck next time."}
              </p>

              <div className="mt-12">
                <button
                  onClick={onPlayAgain}
                  className="w-full max-w-xs mx-auto bg-brand text-black text-lg font-bold py-4 rounded-lg shadow-lg shadow-lime-500/20 hover:bg-white transition-all duration-300 transform hover:scale-105 active:scale-100"
                >
                  PLAY AGAIN
                </button>
              </div>
        </Card>
    </div>
  );
};

export default BetResult;
