/**
 * Winning Numbers Component
 * Displays the winning numbers from the lottery draw
 */

import React from 'react';
import styled from 'styled-components';
import Card from './UI/Card';
import { useLottery } from '../hooks/useLottery';

const NumbersCard = styled(Card)`
  text-align: center;
`;

const Title = styled.h3`
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.25rem;
  font-weight: 700;
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
`;

const NumbersContainer = styled.div`
  display: flex;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  flex-wrap: wrap;
  margin: ${({ theme }) => theme.spacing.lg} 0;
`;

const NumberBall = styled.div`
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: linear-gradient(135deg, ${({ theme }) => theme.colors.primary}, ${({ theme }) => theme.colors.primaryDark});
  color: white;
  font-size: 1.25rem;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px ${({ theme }) => theme.colors.primary}40;
  animation: bounce 0.6s ease-in-out;
  
  @keyframes bounce {
    0%, 100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-10px);
    }
  }
  
  @media (min-width: 768px) {
    width: 60px;
    height: 60px;
    font-size: 1.5rem;
  }
`;

const EmptyState = styled.div`
  padding: ${({ theme }) => theme.spacing.xl} ${({ theme }) => theme.spacing.lg};
  color: ${({ theme }) => theme.colors.text};
  font-size: 1rem;
  text-align: center;
`;

const DrawDate = styled.div`
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.875rem;
  margin-top: ${({ theme }) => theme.spacing.md};
`;

const StatusMessage = styled.div<{ $type: 'info' | 'warning' }>`
  padding: ${({ theme }) => theme.spacing.md};
  background: ${({ $type, theme }) =>
    $type === 'warning'
      ? theme.mode === 'dark' ? 'rgba(255, 193, 7, 0.1)' : 'rgba(255, 193, 7, 0.05)'
      : theme.mode === 'dark' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.05)'
  };
  border: 1px solid ${({ $type }) =>
    $type === 'warning' ? 'rgba(255, 193, 7, 0.3)' : 'rgba(59, 130, 246, 0.3)'
  };
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.875rem;
  margin-top: ${({ theme }) => theme.spacing.md};
  line-height: 1.5;
`;

const WinningNumbers: React.FC = () => {
  const { winningNumbers, currentLotteryId, lotteryStatus } = useLottery();
  const numbers = winningNumbers && winningNumbers.length === 6 ? winningNumbers : null;

  // Helper to get appropriate message based on status
  const getEmptyStateMessage = () => {
    if (currentLotteryId === 0) {
      return {
        icon: '🎰',
        title: 'No active lottery',
        subtitle: 'Waiting for the operator to start a new lottery round'
      };
    }

    switch (lotteryStatus) {
      case 0: // Pending
        return {
          icon: '🟡',
          title: 'Lottery is pending',
          subtitle: 'The lottery will open soon for ticket purchases'
        };
      case 1: // Open
        return {
          icon: '🎫',
          title: 'Lottery is open!',
          subtitle: 'Buy your tickets now. Winning numbers will appear after the draw'
        };
      case 2: // Close (Drawing)
        return {
          icon: '🎲',
          title: 'Draw in progress...',
          subtitle: 'Please wait while the winning numbers are being generated'
        };
      case 3: // Claimable
        return {
          icon: '⏳',
          title: 'Loading results...',
          subtitle: 'Results are being loaded from the blockchain'
        };
      default:
        return {
          icon: '❓',
          title: 'Unknown status',
          subtitle: 'Please refresh the page'
        };
    }
  };

  const emptyState = getEmptyStateMessage();

  return (
    <NumbersCard variant="elevated" padding="lg">
      <Title>🎯 Winning Numbers</Title>

      {numbers && numbers.length > 0 ? (
        <>
          <NumbersContainer>
            {numbers.map((number, index) => (
              <NumberBall
                key={index}
                style={{
                  animationDelay: `${index * 0.1}s`,
                }}
              >
                {number}
              </NumberBall>
            ))}
          </NumbersContainer>

          <DrawDate>
            Lottery #{currentLotteryId || '-'}
          </DrawDate>
        </>
      ) : (
        <>
          <EmptyState>
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>{emptyState.icon}</div>
            <div>{emptyState.title}</div>
            <div style={{ fontSize: '0.875rem', marginTop: '0.5rem', opacity: 0.8 }}>
              {emptyState.subtitle}
            </div>
          </EmptyState>

          {lotteryStatus === 3 && (
            <StatusMessage $type="warning">
              ⚠️ If results don't appear after a few moments, try refreshing the page or check the Winners page.
            </StatusMessage>
          )}

          {lotteryStatus === 2 && (
            <StatusMessage $type="info">
              ℹ️ The lottery is being drawn. Results will appear automatically once available.
            </StatusMessage>
          )}

          {lotteryStatus === 1 && (
            <StatusMessage $type="info">
              ℹ️ The lottery is currently open for ticket purchases. Buy your tickets before the draw!
            </StatusMessage>
          )}
        </>
      )}
    </NumbersCard>
  );
};

export default WinningNumbers;
