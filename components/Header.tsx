import React from 'react';
import { Volume2 } from 'lucide-react';

const W3mButton = 'w3m-button' as any;

const Header: React.FC = () => {
  return (
    <header className="sticky top-0 z-50 animate-fade-in">
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-between items-center py-2 px-6 bg-surface border border-border rounded-lg backdrop-blur-lg shadow-2xl shadow-black/20">
            <h1 className="text-xl font-bold tracking-widest group cursor-pointer">
              CHAD<span className="text-brand group-hover:animate-glow-pulse">FLIP</span>
            </h1>
            <div className="flex items-center space-x-6">
              <Volume2 size={20} className="text-secondary hover:text-primary transition-colors cursor-pointer" />
              <W3mButton />
            </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
