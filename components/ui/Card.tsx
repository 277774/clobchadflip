import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className = '' }) => {
  return (
    <div
      className={`bg-surface border border-border rounded-lg backdrop-blur-md shadow-2xl shadow-black/30 p-4 transition-all duration-300 hover:border-brand/50 ${className}`}
    >
      {children}
    </div>
  );
};

export default Card;
