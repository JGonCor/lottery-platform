import React from 'react';
import styled from 'styled-components';
import Card from '../UI/Card';

interface PrizeDistributionChartProps {
  distribution?: {
    match6: number;
    match5: number;
    match4: number;
    match3: number;
    match2: number;
    match1: number;
  };
}

const ChartContainer = styled(Card)`
  padding: ${({ theme }) => theme.spacing.lg};
  margin: ${({ theme }) => theme.spacing.md} 0;
`;

const Title = styled.h3`
  color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  font-size: 1.2rem;
  font-weight: 600;
`;

const BarsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`;

const BarRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const BarLabel = styled.div`
  min-width: 100px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 0.9rem;
`;

const BarTrack = styled.div`
  flex: 1;
  height: 32px;
  background-color: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'
  };
  border-radius: ${({ theme }) => theme.borderRadius.md};
  overflow: hidden;
  position: relative;
`;

const BarFill = styled.div<{ percentage: number; color: string }>`
  height: 100%;
  width: ${({ percentage }) => percentage}%;
  background: ${({ color }) => color};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: ${({ theme }) => theme.spacing.sm};
  color: white;
  font-weight: 700;
  font-size: 0.85rem;
  transition: width 0.5s ease;
  min-width: 40px;
`;

const BarValue = styled.div`
  min-width: 60px;
  text-align: right;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 0.9rem;
`;

const PrizeDistributionChart: React.FC<PrizeDistributionChartProps> = ({
  distribution = {
    match6: 50,
    match5: 20,
    match4: 15,
    match3: 10,
    match2: 3,
    match1: 2,
  }
}) => {
  const colors = {
    match6: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)', // Gold
    match5: 'linear-gradient(135deg, #C0C0C0 0%, #808080 100%)', // Silver
    match4: 'linear-gradient(135deg, #CD7F32 0%, #8B4513 100%)', // Bronze
    match3: 'linear-gradient(135deg, #0FF000 0%, #0BB000 100%)', // Green
    match2: 'linear-gradient(135deg, #00BFFF 0%, #0080FF 100%)', // Blue
    match1: 'linear-gradient(135deg, #FF0000 0%, #FF4500 100%)', // Red
  };

  const maxValue = Math.max(
    distribution.match6,
    distribution.match5,
    distribution.match4,
    distribution.match3,
    distribution.match2,
    distribution.match1
  );

  const calculatePercentage = (value: number) => {
    return maxValue > 0 ? (value / maxValue) * 100 : 0;
  };

  const bars = [
    { label: '6 Numbers', value: distribution.match6, key: 'match6' as const },
    { label: '5 Numbers', value: distribution.match5, key: 'match5' as const },
    { label: '4 Numbers', value: distribution.match4, key: 'match4' as const },
    { label: '3 Numbers', value: distribution.match3, key: 'match3' as const },
    { label: '2 Numbers', value: distribution.match2, key: 'match2' as const },
    { label: '1 Number', value: distribution.match1, key: 'match1' as const },
  ];

  return (
    <ChartContainer>
      <Title>Prize Distribution</Title>
      <BarsContainer>
        {bars.map((bar) => (
          <BarRow key={bar.key}>
            <BarLabel>{bar.label}</BarLabel>
            <BarTrack>
              <BarFill 
                percentage={calculatePercentage(bar.value)} 
                color={colors[bar.key]}
              >
                {bar.value}%
              </BarFill>
            </BarTrack>
            <BarValue>{bar.value}%</BarValue>
          </BarRow>
        ))}
      </BarsContainer>
    </ChartContainer>
  );
};

export default PrizeDistributionChart;

