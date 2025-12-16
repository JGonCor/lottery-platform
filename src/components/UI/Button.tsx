/**
 * Button Component
 * Reusable button with different variants and sizes
 */

import React from 'react';
import styled, { css } from 'styled-components';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
}

const getVariantStyles = (variant: string, theme: any) => {
  switch (variant) {
    case 'primary':
      return css`
        background: ${theme.colors.gradientPrimary};
        color: white;
        border: none;
        box-shadow: 0 2px 8px rgba(15, 240, 0, 0.2);
        position: relative;
        overflow: hidden;
        
        &::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
          transition: left 0.5s;
        }
        
        &:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(15, 240, 0, 0.4);
          
          &::before {
            left: 100%;
          }
        }
        
        &:active:not(:disabled) {
          transform: translateY(0);
          box-shadow: 0 2px 8px rgba(15, 240, 0, 0.3);
        }
      `;
    
    case 'secondary':
      return css`
        background: ${theme.colors.secondary};
        color: white;
        border: none;
        box-shadow: 0 2px 8px ${theme.colors.secondary}40;
        
        &:hover:not(:disabled) {
          background: ${theme.colors.secondaryDark};
          transform: translateY(-2px);
          box-shadow: 0 4px 12px ${theme.colors.secondary}60;
        }
        
        &:active:not(:disabled) {
          transform: translateY(0);
        }
      `;
    
    case 'outline':
      return css`
        background: transparent;
        color: ${theme.colors.primary};
        border: 2px solid ${theme.colors.primary};
        
        &:hover:not(:disabled) {
          background: ${theme.colors.primary}15;
          border-color: ${theme.colors.primaryBright};
          transform: translateY(-1px);
          box-shadow: 0 4px 12px ${theme.colors.primary}30;
        }
        
        &:active:not(:disabled) {
          transform: translateY(0);
        }
      `;
    
    case 'ghost':
      return css`
        background: transparent;
        color: ${theme.colors.text};
        border: none;
        
        &:hover:not(:disabled) {
          background: ${theme.mode === 'dark' 
            ? theme.colors.backgroundDisabled 
            : theme.colors.backgroundAlt2};
          transform: translateY(-1px);
        }
        
        &:active:not(:disabled) {
          transform: translateY(0);
        }
      `;
    
    case 'danger':
      return css`
        background: ${theme.colors.failure};
        color: white;
        border: none;
        box-shadow: 0 2px 8px ${theme.colors.failure}40;
        
        &:hover:not(:disabled) {
          background: ${theme.colors.failureBright};
          transform: translateY(-2px);
          box-shadow: 0 4px 12px ${theme.colors.failure}60;
        }
        
        &:active:not(:disabled) {
          transform: translateY(0);
        }
      `;
    
    default:
      return '';
  }
};

const getSizeStyles = (size: string) => {
  switch (size) {
    case 'sm':
      return css`
        padding: 8px 16px;
        font-size: 0.875rem;
        min-height: 36px;
      `;
    
    case 'md':
      return css`
        padding: 12px 24px;
        font-size: 1rem;
        min-height: 44px;
      `;
    
    case 'lg':
      return css`
        padding: 16px 32px;
        font-size: 1.125rem;
        min-height: 52px;
      `;
    
    default:
      return '';
  }
};

const StyledButton = styled.button<{
  $variant: string;
  $size: string;
  $fullWidth?: boolean;
  $loading?: boolean;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: inherit;
  font-weight: 600;
  text-align: center;
  text-decoration: none;
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
  white-space: nowrap;
  
  ${({ $variant, theme }) => getVariantStyles($variant, theme)}
  ${({ $size }) => getSizeStyles($size)}
  
  ${({ $fullWidth }) =>
    $fullWidth &&
    css`
      width: 100%;
    `}
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none !important;
    box-shadow: none !important;
  }
  
  ${({ $loading }) =>
    $loading &&
    css`
      pointer-events: none;
      opacity: 0.8;
    `}
  
  &:active:not(:disabled) {
    transform: translateY(0);
  }
  
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

const LoadingSpinner = styled.span`
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled = false,
  children,
  ...props
}) => {
  return (
    <StyledButton
      $variant={variant}
      $size={size}
      $fullWidth={fullWidth}
      $loading={loading}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <LoadingSpinner />}
      {children}
    </StyledButton>
  );
};

export default Button;

