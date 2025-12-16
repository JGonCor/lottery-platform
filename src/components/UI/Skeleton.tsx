import React from 'react';
import styled, { keyframes } from 'styled-components';

const shimmer = keyframes`
  0% {
    background-position: -1000px 0;
  }
  100% {
    background-position: 1000px 0;
  }
`;

const StyledSkeleton = styled.div<{
  width?: string;
  height?: string;
  variant?: 'text' | 'circular' | 'rectangular';
}>`
  background: ${({ theme }) =>
    `linear-gradient(
      90deg,
      ${theme.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} 25%,
      ${theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'} 50%,
      ${theme.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} 75%
    )`};
  background-size: 2000px 100%;
  animation: ${shimmer} 1.5s infinite;
  
  ${({ width }) => width && `width: ${width};`}
  ${({ height }) => height && `height: ${height};`}
  
  ${({ variant }) => {
    switch (variant) {
      case 'circular':
        return 'border-radius: 50%;';
      case 'text':
        return 'border-radius: 4px; height: 1em; transform: scale(1, 0.6);';
      case 'rectangular':
      default:
        return 'border-radius: 8px;';
    }
  }}
`;

interface SkeletonProps {
  width?: string;
  height?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  className?: string;
  style?: React.CSSProperties;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = '20px',
  variant = 'rectangular',
  className,
  style,
}) => {
  return (
    <StyledSkeleton
      width={width}
      height={height}
      variant={variant}
      className={className}
      style={style}
    />
  );
};

// Skeleton predefinidos
export const SkeletonCard = styled.div`
  padding: ${({ theme }) => theme.spacing.lg};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  background: ${({ theme }) => theme.colors.cardBackground};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
`;

export const SkeletonTicket = () => (
  <SkeletonCard>
    <Skeleton width="60%" height="24px" style={{ marginBottom: '16px' }} />
    <Skeleton width="100%" height="60px" style={{ marginBottom: '12px' }} />
    <div style={{ display: 'flex', gap: '8px' }}>
      <Skeleton width="48%" height="40px" />
      <Skeleton width="48%" height="40px" />
    </div>
  </SkeletonCard>
);

export const SkeletonPrize = () => (
  <SkeletonCard>
    <Skeleton variant="circular" width="80px" height="80px" style={{ margin: '0 auto 16px' }} />
    <Skeleton width="70%" height="20px" style={{ margin: '0 auto 8px' }} />
    <Skeleton width="50%" height="16px" style={{ margin: '0 auto' }} />
  </SkeletonCard>
);

export const SkeletonText = ({ lines = 3 }: { lines?: number }) => (
  <>
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        width={i === lines - 1 ? '70%' : '100%'}
        variant="text"
        style={{ marginBottom: '8px' }}
      />
    ))}
  </>
);

export default Skeleton;

