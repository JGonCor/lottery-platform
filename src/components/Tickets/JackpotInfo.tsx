import React, { useEffect } from 'react';
import styled from 'styled-components';
import Card from '../UI/Card';
import AnimatedCounter from '../Animations/AnimatedCounter';
import CountdownTimer from '../Animations/CountdownTimer';
import { motion } from 'framer-motion';
import { useLottery } from '../../store';

const JackpotCard = styled(Card)`
  text-align: center;
  background: linear-gradient(135deg, ${({ theme }) => theme.colors.primary}20, ${({ theme }) => theme.colors.yellow}20);
  border: 2px solid ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const JackpotTitle = styled.h2`
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.5rem;
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  font-weight: 700;
`;

const JackpotAmount = styled(motion.div)`
  font-size: 3rem;
  font-weight: 900;
  color: ${({ theme }) => theme.colors.yellow};
  margin: ${({ theme }) => theme.spacing.lg} 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
  
  @media (max-width: 768px) {
    font-size: 2.2rem;
  }
`;

const JackpotInfoContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: ${({ theme }) => theme.spacing.lg};
  margin: ${({ theme }) => theme.spacing.xl} 0;
`;

const InfoItem = styled.div`
  text-align: center;
`;

const InfoValue = styled.div`
  font-size: 1.5rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const InfoLabel = styled.div`
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.text};
  text-transform: uppercase;
  letter-spacing: 1px;
`;

const NextDrawInfo = styled.div`
  background-color: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
  padding: ${({ theme }) => theme.spacing.lg};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  margin-top: ${({ theme }) => theme.spacing.lg};
  
  h3 {
    margin: 0 0 ${({ theme }) => theme.spacing.md} 0;
    color: ${({ theme }) => theme.colors.text};
    font-size: 1.1rem;
  }
`;


const JackpotInfo: React.FC = () => {
  const { 
    jackpot, 
    ticketPrice, 
    timeUntilDraw, 
    loading,
    refreshData 
  } = useLottery();

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const displayPrice = parseFloat(ticketPrice || '5');
  const displayJackpot = parseFloat(jackpot || '0');

  return (
    <JackpotCard>
      <JackpotTitle>Current Jackpot</JackpotTitle>
      
      <JackpotAmount
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ 
          type: "spring", 
          stiffness: 200, 
          damping: 10 
        }}
      >
        <AnimatedCounter 
          value={displayJackpot} 
          formatter={val => val.toLocaleString()} 
          suffix=" USDT"
          duration={2}
        />
      </JackpotAmount>
      
      <JackpotInfoContainer>
        <InfoItem>
          <InfoValue>
            <AnimatedCounter 
              value={displayPrice} 
              formatter={val => val.toFixed(2)} 
              suffix=" USDT" 
            />
          </InfoValue>
          <InfoLabel>Ticket Price</InfoLabel>
        </InfoItem>
        
        <InfoItem>
          <InfoValue>{loading ? 'Loading...' : 'Daily'}</InfoValue>
          <InfoLabel>Draw Frequency</InfoLabel>
        </InfoItem>
      </JackpotInfoContainer>
      
      <NextDrawInfo>
        <h3>Next Draw In:</h3>
        <CountdownTimer 
          targetTime={timeUntilDraw}
          onComplete={() => {
            console.log('Draw completed!');
            refreshData(); // Refresh data after draw
          }}
        />
      </NextDrawInfo>
      
    </JackpotCard>
  );
};

export default JackpotInfo;