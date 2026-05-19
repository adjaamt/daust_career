import React from 'react';

const GlassCard = ({ children, className = '', hoverGlow = false, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={`glass-panel rounded-2xl p-6 transition-all duration-300 ${
        hoverGlow ? 'glass-panel-hover' : ''
      } ${onClick ? 'cursor-pointer active:scale-98' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

export default GlassCard;
