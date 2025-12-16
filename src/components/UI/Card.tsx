/**
 * Card Component
 * Reusable card container with different variants
 */

import React from 'react';
import styled, { css } from 'styled-components';

export interface CardProps {
  variant?: 'default' | 'elevated' | 'outlined' | 'flat';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}

const getVariantStyles = (variant: string, theme: any) => {
  switch (variant) {
    case 'elevated':
      return css`
        background: ${theme.colors.cardBackground};
        box-shadow: ${theme.shadows.lg};
        border: 1px solid ${theme.colors.cardBorder};
        
        &::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, 
            transparent, 
            ${theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'}, 
            transparent
          );
        }
      `;
    
    case 'outlined':
      return css`
        background: ${theme.colors.cardBackground};
        box-shadow: none;
        border: 2px solid ${theme.colors.cardBorder};
      `;
    
    case 'flat':
      return css`
        background: ${theme.colors.cardBackground};
        box-shadow: none;
        border: none;
      `;
    
    case 'default':
    default:
      return css`
        background: ${theme.colors.cardBackground};
        box-shadow: ${theme.shadows.md};
        border: 1px solid ${theme.colors.cardBorder};
      `;
  }
};

const getPaddingStyles = (padding: string, theme: any) => {
  switch (padding) {
    case 'none':
      return css`padding: 0;`;
    case 'sm':
      return css`padding: ${theme.spacing.sm};`;
    case 'md':
      return css`padding: ${theme.spacing.md};`;
    case 'lg':
      return css`padding: ${theme.spacing.lg};`;
    default:
      return css`padding: ${theme.spacing.md};`;
  }
};

const StyledCard = styled.div<{
  $variant: string;
  $padding: string;
  $hover?: boolean;
  $clickable?: boolean;
}>`
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
  
  ${({ $variant, theme }) => getVariantStyles($variant, theme)}
  ${({ $padding, theme }) => getPaddingStyles($padding, theme)}
  
  ${({ $hover, theme }) =>
    $hover &&
    css`
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      
      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 32px ${theme.mode === 'dark' 
          ? 'rgba(15, 240, 0, 0.2)' 
          : 'rgba(15, 240, 0, 0.15)'};
        border-color: ${theme.colors.primary}40;
      }
    `}
  
  ${({ $clickable }) =>
    $clickable &&
    css`
      cursor: pointer;
    `}
`;

const Card: React.FC<CardProps> = ({
  variant = 'default',
  padding = 'md',
  hover = false,
  children,
  className,
  onClick,
  style,
}) => {
  return (
    <StyledCard
      $variant={variant}
      $padding={padding}
      $hover={hover}
      $clickable={!!onClick}
      className={className}
      onClick={onClick}
      style={style}
    >
      {children}
    </StyledCard>
  );
};

export default Card;

