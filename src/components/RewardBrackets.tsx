/**
 * Reward Brackets Component
 * Displays the prize distribution across different tiers using real contract data
 */

import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import Card from './UI/Card';
import { useLottery } from '../hooks/useLottery';
import logger from '../utils/logger';

const BracketsCard = styled(Card)``;

const Title = styled.h3`
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.25rem;
  font-weight: 700;
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
  text-align: center;
`;

const BracketsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`;

const BracketRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.md};
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'linear-gradient(135deg, rgba(15, 240, 0, 0.05), rgba(11, 176, 0, 0.02))'
      : 'linear-gradient(135deg, rgba(15, 240, 0, 0.02), rgba(11, 176, 0, 0.05))'};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(15, 240, 0, 0.1)' : 'rgba(15, 240, 0, 0.15)'};
  transition: all 0.2s ease;
  
  &:hover {
    transform: translateX(4px);
    box-shadow: 0 2px 8px ${({ theme }) => theme.colors.primary}20;
  }
`;

const BracketInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const BracketTier = styled.div`
  font-size: 1rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const BracketMatch = styled.div`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.text};
`;

const BracketPrize = styled.div`
  text-align: right;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const PrizePercent = styled.div`
  font-size: 1.125rem;
  font-weight: 800;
  color: ${({ theme }) => theme.colors.primary};
`;

const PrizeLabel = styled.div`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.text};
  text-transform: uppercase;
`;

const PrizeAmount = styled.div`
  font-size: 0.9rem;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primary};
  margin-top: ${({ theme }) => theme.spacing.xs};
`;

const WinnersCount = styled.div`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.textSubtle};
`;

const Icon = styled.span`
  font-size: 1.25rem;
`;

interface BracketData {
  tier: number;
  icon: string;
  name: string;
  match: string;
  percent: number;
  prizePerWinner?: string;
  winnersCount?: number;
}

const RewardBrackets: React.FC = () => {
  const { lotteryStatus, currentLotteryId, getRewardsBreakdown } = useLottery();
  const [brackets, setBrackets] = useState<BracketData[]>([]);
  const [loading, setLoading] = useState(true);

  // Icons and labels (static)
  const bracketConfig = [
    { icon: '🥇', name: '1st Level', match: '6 matching numbers' },
    { icon: '🥈', name: '2nd Level', match: '5 matching numbers' },
    { icon: '🥉', name: '3rd Level', match: '4 matching numbers' },
    { icon: '🎖️', name: '4th Level', match: '3 matching numbers' },
    { icon: '🏅', name: '5th Level', match: '2 matching numbers' },
  ];

  useEffect(() => {
    const loadBracketData = async () => {
      try {
        setLoading(true);

        if (currentLotteryId === 0) {
          // No lottery exists, show default with 0 percentages
          setBrackets(bracketConfig.map((config, idx) => ({
            tier: idx + 1,
            ...config,
            percent: 0,
          })));
          setLoading(false);
          return;
        }

        // Use the new getRewardsBreakdown function from hook
        const rewardsData = await getRewardsBreakdown(currentLotteryId);

        if (!rewardsData) {
          logger.warn('No rewards data available');
          // Show default brackets with 0 percentages
          setBrackets(bracketConfig.map((config, idx) => ({
            tier: idx + 1,
            ...config,
            percent: 0,
          })));
          setLoading(false);
          return;
        }

        const { rewardsBreakdown, usdtPerBracket, countWinnersPerBracket } = rewardsData;

        // Map brackets (tier 1-5 corresponds to brackets 5-1, which are 6-2 matches)
        const newBrackets: BracketData[] = bracketConfig.map((config, idx) => {
          const bracketIndex = 5 - idx; // 5, 4, 3, 2, 1 for 6, 5, 4, 3, 2 matches
          const rewardPercent = Number(rewardsBreakdown[bracketIndex] || 0) / 100; // Convert from basis points to percent

          let prizePerWinner: string | undefined;
          let winnersCount: number | undefined;

          // If lottery is Claimable (status 3), show actual prizes and winners
          if (lotteryStatus === 3) {
            prizePerWinner = parseFloat(usdtPerBracket[bracketIndex] || '0').toFixed(2);
            winnersCount = Number(countWinnersPerBracket[bracketIndex] || 0);
          }

          return {
            tier: idx + 1,
            ...config,
            percent: rewardPercent,
            prizePerWinner,
            winnersCount,
          };
        });

        setBrackets(newBrackets);
        logger.debug('Reward brackets loaded', { lotteryId: currentLotteryId, status: lotteryStatus, brackets: newBrackets });
      } catch (error) {
        logger.error('Failed to load reward brackets', error);
        // Fallback to default brackets
        setBrackets(bracketConfig.map((config, idx) => ({
          tier: idx + 1,
          ...config,
          percent: 0,
        })));
      } finally {
        setLoading(false);
      }
    };

    loadBracketData();
  }, [currentLotteryId, lotteryStatus, getRewardsBreakdown]);

  return (
    <BracketsCard variant="elevated" padding="lg">
      <Title>🏆 Reward Distribution</Title>

      <BracketsList>
        {brackets.map((bracket) => (
          <BracketRow key={bracket.tier}>
            <BracketInfo>
              <BracketTier>
                <Icon>{bracket.icon}</Icon>
                {bracket.name}
              </BracketTier>
              <BracketMatch>{bracket.match}</BracketMatch>
            </BracketInfo>

            <BracketPrize>
              <PrizePercent>{bracket.percent.toFixed(2)}%</PrizePercent>
              <PrizeLabel>of the prize pool</PrizeLabel>

              {/* Show actual prize amounts if lottery is Claimable */}
              {bracket.prizePerWinner && bracket.winnersCount !== undefined && (
                <>
                  <PrizeAmount>{bracket.prizePerWinner} USDT per winner</PrizeAmount>
                  <WinnersCount>{bracket.winnersCount} winner{bracket.winnersCount !== 1 ? 's' : ''}</WinnersCount>
                </>
              )}
            </BracketPrize>
          </BracketRow>
        ))}
      </BracketsList>
    </BracketsCard>
  );
};

export default RewardBrackets;
