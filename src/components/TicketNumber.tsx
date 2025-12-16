import React from 'react';
import styled from 'styled-components';

interface TicketNumberProps {
  number: number;
  size?: 'small' | 'medium' | 'large';
  isSelected?: boolean;
  isWinning?: boolean;
  onClick?: () => void;
}

const NumberBall = styled.div<{ 
  size: 'small' | 'medium' | 'large';
  isSelected: boolean;
  isWinning: boolean;
  clickable: boolean;
}>`
  width: ${({ size }) => {
    switch (size) {
      case 'small': return '32px';
      case 'large': return '56px';
      default: return '44px';
    }
  }};
  height: ${({ size }) => {
    switch (size) {
      case 'small': return '32px';
      case 'large': return '56px';
      default: return '44px';
    }
  }};
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: ${({ size }) => {
    switch (size) {
      case 'small': return '0.9rem';
      case 'large': return '1.4rem';
      default: return '1.1rem';
    }
  }};
  cursor: ${({ clickable }) => clickable ? 'pointer' : 'default'};
  transition: all 0.2s ease;
  
  background: ${({ isSelected, isWinning, theme }) => {
    if (isWinning) {
      return 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)';
    }
    if (isSelected) {
      return 'linear-gradient(135deg, #0FF000 0%, #0BB000 100%)';
    }
    return theme.mode === 'dark' 
      ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
      : 'linear-gradient(135deg, rgba(0, 0, 0, 0.05) 0%, rgba(0, 0, 0, 0.1) 100%)';
  }};
  
  color: ${({ isSelected, isWinning, theme }) => 
    isSelected || isWinning ? 'white' : theme.colors.text
  };
  
  border: 2px solid ${({ isSelected, isWinning, theme }) => {
    if (isWinning) return '#FFD700';
    if (isSelected) return '#0FF000';
    return theme.colors.cardBorder;
  }};
  
  box-shadow: ${({ isSelected, isWinning }) => {
    if (isWinning) return '0 4px 12px rgba(255, 215, 0, 0.4)';
    if (isSelected) return '0 4px 12px rgba(15, 240, 0, 0.3)';
    return '0 2px 4px rgba(0, 0, 0, 0.1)';
  }};
  
  &:hover {
    transform: ${({ clickable }) => clickable ? 'scale(1.1)' : 'none'};
    box-shadow: ${({ isSelected, isWinning }) => {
      if (isWinning) return '0 6px 16px rgba(255, 215, 0, 0.5)';
      if (isSelected) return '0 6px 16px rgba(15, 240, 0, 0.4)';
      return '0 4px 8px rgba(0, 0, 0, 0.15)';
    }};
  }
  
  &:active {
    transform: ${({ clickable }) => clickable ? 'scale(0.95)' : 'none'};
  }
`;

const TicketNumber: React.FC<TicketNumberProps> = ({
  number,
  size = 'medium',
  isSelected = false,
  isWinning = false,
  onClick,
}) => {
  return (
    <NumberBall
      size={size}
      isSelected={isSelected}
      isWinning={isWinning}
      clickable={!!onClick}
      onClick={onClick}
    >
      {number}
    </NumberBall>
  );
};

export default TicketNumber;

