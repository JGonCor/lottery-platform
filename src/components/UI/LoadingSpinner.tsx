/**
 * Loading Spinner Component
 * Different loading indicators for various use cases
 */

import React from 'react';
import styled, { keyframes } from 'styled-components';

export interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  message?: string;
  fullScreen?: boolean;
}

const spin = keyframes`
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
`;

const pulse = keyframes`
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
`;

const Container = styled.div<{ $fullScreen?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md};
  
  ${({ $fullScreen }) =>
    $fullScreen &&
    `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(4px);
      z-index: 9999;
    `}
`;

const Spinner = styled.div<{ $size: string }>`
  border: 3px solid ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
  };
  border-top-color: ${({ theme }) => theme.colors.primary};
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
  
  ${({ $size }) => {
    switch ($size) {
      case 'small':
        return `
          width: 24px;
          height: 24px;
          border-width: 2px;
        `;
      case 'medium':
        return `
          width: 40px;
          height: 40px;
          border-width: 3px;
        `;
      case 'large':
        return `
          width: 60px;
          height: 60px;
          border-width: 4px;
        `;
      default:
        return `
          width: 40px;
          height: 40px;
        `;
    }
  }}
`;

const Message = styled.p`
  color: ${({ theme }) => theme.colors.text};
  font-size: 1rem;
  font-weight: 500;
  margin: 0;
  animation: ${pulse} 1.5s ease-in-out infinite;
`;

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  message,
  fullScreen = false,
}) => {
  return (
    <Container $fullScreen={fullScreen}>
      <Spinner $size={size} />
      {message && <Message>{message}</Message>}
    </Container>
  );
};

// Lottery-themed spinner
const LotteryBall = styled.div<{ $delay: number }>`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: linear-gradient(135deg, ${({ theme }) => theme.colors.primary}, ${({ theme }) => theme.colors.primaryDark});
  animation: ${pulse} 1.4s ease-in-out ${({ $delay }) => $delay}s infinite;
`;

const BallsContainer = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

export const LotterySpinner: React.FC<{ size?: 'small' | 'medium' | 'large'; message?: string }> = ({
  size = 'medium',
  message,
}) => {
  const ballCount = size === 'small' ? 3 : size === 'large' ? 6 : 5;
  
  return (
    <Container>
      <BallsContainer>
        {Array.from({ length: ballCount }).map((_, index) => (
          <LotteryBall key={index} $delay={index * 0.15} />
        ))}
      </BallsContainer>
      {message && <Message>{message}</Message>}
    </Container>
  );
};

export default LoadingSpinner;

