import React from 'react';
import styled, { css, keyframes } from 'styled-components';

type BadgeVariant = 'success' | 'error' | 'warning' | 'info' | 'pending' | 'primary';
type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  variant: BadgeVariant;
  size?: BadgeSize;
  pulse?: boolean;
  children: React.ReactNode;
  icon?: string;
  className?: string;
}

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
`;

const getVariantStyles = (variant: BadgeVariant, theme: any) => {
  const variants = {
    success: css`
      background: ${theme.colors.success}20;
      color: ${theme.colors.success};
      border: 1px solid ${theme.colors.success};
    `,
    error: css`
      background: ${theme.colors.failure}20;
      color: ${theme.colors.failure};
      border: 1px solid ${theme.colors.failure};
    `,
    warning: css`
      background: ${theme.colors.warning}20;
      color: ${theme.colors.warning};
      border: 1px solid ${theme.colors.warning};
    `,
    info: css`
      background: ${theme.colors.info}20;
      color: ${theme.colors.info};
      border: 1px solid ${theme.colors.info};
    `,
    primary: css`
      background: ${theme.colors.primary}20;
      color: ${theme.colors.primary};
      border: 1px solid ${theme.colors.primary};
    `,
    pending: css`
      background: ${theme.colors.textDisabled}20;
      color: ${theme.colors.textSubtle};
      border: 1px solid ${theme.colors.textDisabled};
    `,
  };
  return variants[variant];
};

const getSizeStyles = (size: BadgeSize) => {
  const sizes = {
    sm: css`
      padding: 4px 8px;
      font-size: 11px;
      gap: 4px;
      
      &::before {
        width: 5px;
        height: 5px;
      }
    `,
    md: css`
      padding: 6px 12px;
      font-size: 12px;
      gap: 6px;
      
      &::before {
        width: 6px;
        height: 6px;
      }
    `,
    lg: css`
      padding: 8px 16px;
      font-size: 14px;
      gap: 8px;
      
      &::before {
        width: 8px;
        height: 8px;
      }
    `,
  };
  return sizes[size];
};

const StyledBadge = styled.div<{
  $variant: BadgeVariant;
  $size: BadgeSize;
  $pulse?: boolean;
}>`
  display: inline-flex;
  align-items: center;
  border-radius: 16px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
  transition: all 0.2s ease;
  
  ${({ $variant, theme }) => getVariantStyles($variant, theme)}
  ${({ $size }) => getSizeStyles($size)}
  
  &::before {
    content: '';
    border-radius: 50%;
    background: currentColor;
    flex-shrink: 0;
    ${({ $pulse }) =>
      $pulse &&
      css`
        animation: ${pulse} 2s infinite;
      `}
  }
  
  &:hover {
    transform: scale(1.05);
  }
`;

const Icon = styled.span`
  display: flex;
  align-items: center;
  font-size: 1.2em;
`;

const Badge: React.FC<BadgeProps> = ({
  variant,
  size = 'md',
  pulse = false,
  children,
  icon,
  className,
}) => {
  return (
    <StyledBadge $variant={variant} $size={size} $pulse={pulse} className={className}>
      {icon && <Icon>{icon}</Icon>}
      {children}
    </StyledBadge>
  );
};

export default Badge;

