import React from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import Button from './UI/Button';

interface BuyTicketsButtonProps {
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  variant?: 'primary' | 'secondary';
}

const StyledButton = styled(Button)<{ size: string }>`
  font-size: ${({ size }) => {
    switch (size) {
      case 'sm': return '0.9rem';
      case 'lg': return '1.2rem';
      default: return '1rem';
    }
  }};
  padding: ${({ size, theme }) => {
    switch (size) {
      case 'sm': return `${theme.spacing.sm} ${theme.spacing.md}`;
      case 'lg': return `${theme.spacing.lg} ${theme.spacing.xl}`;
      default: return `${theme.spacing.md} ${theme.spacing.lg}`;
    }
  }};
  font-weight: 700;
  background: linear-gradient(135deg, #0FF000 0%, #0BB000 100%);
  border: none;
  box-shadow: 0 4px 12px rgba(15, 240, 0, 0.3);
  transition: all 0.3s ease;
  
  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(15, 240, 0, 0.4);
    background: linear-gradient(135deg, #0FF000 0%, #0DD000 100%);
  }
  
  &:active:not(:disabled) {
    transform: translateY(0);
  }
`;

const BuyTicketsButton: React.FC<BuyTicketsButtonProps> = ({
  size = 'md',
  fullWidth = false,
  variant = 'primary',
}) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate('/');
    // Scroll to buy tickets section
    setTimeout(() => {
      const buySection = document.getElementById('buy-tickets');
      if (buySection) {
        buySection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  return (
    <StyledButton
      onClick={handleClick}
      size={size}
      fullWidth={fullWidth}
      variant={variant}
    >
      🎫 Buy Tickets Now
    </StyledButton>
  );
};

export default BuyTicketsButton;

