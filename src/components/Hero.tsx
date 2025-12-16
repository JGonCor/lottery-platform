/**
 * Hero Component - Unified Jackpot & Next Draw Display
 * Main banner showing jackpot amount, countdown, and lottery status
 */
import React, { useEffect, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { useLottery } from '../hooks/useLottery';
import { Link } from 'react-router-dom';
import logo from '../../Logo.png';

const pulse = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); }
`;

const glow = keyframes`
  0%, 100% { box-shadow: 0 0 20px rgba(15, 240, 0, 0.3); }
  50% { box-shadow: 0 0 40px rgba(15, 240, 0, 0.5); }
`;

const HeroContainer = styled.div`
  text-align: center;
  padding: ${({ theme }) => theme.spacing.lg};
  
  @media (min-width: 768px) {
    padding: ${({ theme }) => `${theme.spacing.xl} ${theme.spacing.lg}`};
  }
`;

const LogoRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const LogoImage = styled.img`
  width: 48px;
  height: 48px;
  
  @media (min-width: 768px) {
    width: 56px;
    height: 56px;
  }
`;

const Title = styled.h1`
  font-size: 2rem;
  font-weight: 800;
  margin: 0;
  background: linear-gradient(135deg, ${({ theme }) => theme.colors.primary}, ${({ theme }) => theme.colors.yellow});
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  line-height: 1.2;
  
  @media (min-width: 768px) {
    font-size: 2.5rem;
  }
`;

const Subtitle = styled.p`
  font-size: 1rem;
  color: ${({ theme }) => theme.colors.textSecondary};
  margin: ${({ theme }) => theme.spacing.sm} auto ${({ theme }) => theme.spacing.xl};
  max-width: 500px;
  line-height: 1.5;
`;

const JackpotCard = styled.div`
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'linear-gradient(135deg, #1a2e1a 0%, #0d1f0d 100%)'
      : 'linear-gradient(135deg, #f0fff0 0%, #e8f5e8 100%)'};
  border: 2px solid ${({ theme }) => theme.colors.primary}50;
  border-radius: 24px;
  padding: ${({ theme }) => theme.spacing.xl};
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
  animation: ${glow} 3s ease-in-out infinite;
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: -50%;
    left: -50%;
    width: 200%;
    height: 200%;
    background: radial-gradient(circle, ${({ theme }) => theme.colors.primary}10 0%, transparent 60%);
    pointer-events: none;
  }
`;

const JackpotContent = styled.div`
  position: relative;
  z-index: 1;
`;

const JackpotLabel = styled.div`
  font-size: 0.85rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
  text-transform: uppercase;
  letter-spacing: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const JackpotAmount = styled.div`
  font-size: 3rem;
  font-weight: 900;
  color: ${({ theme }) => theme.colors.primary};
  font-family: 'Arial Black', sans-serif;
  text-shadow: 0 0 30px ${({ theme }) => theme.colors.primary}40;
  animation: ${pulse} 2s ease-in-out infinite;
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  
  @media (min-width: 768px) {
    font-size: 4rem;
  }
`;

const JackpotCurrency = styled.span`
  font-size: 1.25rem;
  font-weight: 700;
  opacity: 0.8;
  
  @media (min-width: 768px) {
    font-size: 1.5rem;
  }
`;

const Divider = styled.div`
  height: 1px;
  background: linear-gradient(90deg, transparent, ${({ theme }) => theme.colors.primary}40, transparent);
  margin: ${({ theme }) => theme.spacing.lg} 0;
`;

const StatusBadge = styled.div<{ $status: number }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
  background: ${({ $status }) => {
    switch ($status) {
      case 0: return 'rgba(255, 193, 7, 0.15)';
      case 1: return 'rgba(34, 197, 94, 0.15)';
      case 2: return 'rgba(59, 130, 246, 0.15)';
      case 3: return 'rgba(168, 85, 247, 0.15)';
      default: return 'rgba(239, 68, 68, 0.15)';
    }
  }};
  color: ${({ $status }) => {
    switch ($status) {
      case 0: return '#ffc107';
      case 1: return '#22c55e';
      case 2: return '#3b82f6';
      case 3: return '#a855f7';
      default: return '#ef4444';
    }
  }};
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const CountdownSection = styled.div`
  margin-top: ${({ theme }) => theme.spacing.sm};
`;

const CountdownLabel = styled.div`
  font-size: 0.8rem;
  color: ${({ theme }) => theme.colors.textSecondary};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
  text-transform: uppercase;
  letter-spacing: 1px;
`;

const CountdownGrid = styled.div`
  display: flex;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  
  @media (min-width: 768px) {
    gap: ${({ theme }) => theme.spacing.md};
  }
`;

const TimeBlock = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 50px;
  
  @media (min-width: 768px) {
    min-width: 60px;
  }
`;

const TimeValue = styled.div`
  font-size: 1.5rem;
  font-weight: 800;
  color: ${({ theme }) => theme.colors.text};
  background: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};
  border-radius: 12px;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  min-width: 50px;
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'};
  
  @media (min-width: 768px) {
    font-size: 1.75rem;
    min-width: 60px;
  }
`;

const TimeLabel = styled.div`
  font-size: 0.65rem;
  color: ${({ theme }) => theme.colors.textSecondary};
  text-transform: uppercase;
  margin-top: ${({ theme }) => theme.spacing.xs};
  font-weight: 600;
  letter-spacing: 0.5px;
`;

const InfoRow = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.lg};
  margin-top: ${({ theme }) => theme.spacing.md};
  flex-wrap: wrap;
`;

const InfoItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  font-size: 0.85rem;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const InfoValue = styled.span`
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
`;

const StatusMessage = styled.div<{ $variant: 'info' | 'success' }>`
  margin-top: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.md};
  background: ${({ $variant }) =>
    $variant === 'success'
      ? 'rgba(168, 85, 247, 0.1)'
      : 'rgba(59, 130, 246, 0.1)'};
  border: 1px solid ${({ $variant }) =>
    $variant === 'success'
      ? 'rgba(168, 85, 247, 0.3)'
      : 'rgba(59, 130, 246, 0.3)'};
  border-radius: 12px;
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.text};
  line-height: 1.5;
  
  a {
    color: ${({ theme }) => theme.colors.primary};
    font-weight: 600;
  }
`;

const NoLotteryMessage = styled.div`
  padding: ${({ theme }) => theme.spacing.lg};
  text-align: center;
`;

const NoLotteryTitle = styled.div`
  font-size: 1.25rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const NoLotteryText = styled.div`
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const Hero: React.FC = () => {
  const { jackpot, timeUntilDraw, currentLotteryId, lotteryStatus } = useLottery();
  const [timeLeft, setTimeLeft] = useState(timeUntilDraw);

  useEffect(() => {
    setTimeLeft(timeUntilDraw);
  }, [timeUntilDraw]);

  const formattedJackpot = parseFloat(jackpot || '0').toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  // Calculate time values
  const days = Math.floor(timeLeft / 86400);
  const hours = Math.floor((timeLeft % 86400) / 3600);
  const minutes = Math.floor((timeLeft % 3600) / 60);
  const seconds = timeLeft % 60;
  const formatTime = (value: number) => String(value).padStart(2, '0');

  // Get status badge text
  const getStatusText = (status: number) => {
    switch (status) {
      case 0: return '🟡 Pending';
      case 1: return '🟢 Open';
      case 2: return '🔵 Drawing';
      case 3: return '🏆 Claimable';
      default: return '❓ Unknown';
    }
  };

  return (
    <HeroContainer>
      <LogoRow>
        <LogoImage src={logo} alt="Nexus Lottery Logo" />
        <Title>Nexus Lottery</Title>
      </LogoRow>
      
      <Subtitle>
        The decentralized lottery on BSC. Match numbers left to right to win big!
      </Subtitle>

      <JackpotCard>
        <JackpotContent>
          <JackpotLabel>
            💰 Current Jackpot
          </JackpotLabel>
          <JackpotAmount>
            ${formattedJackpot}
            <JackpotCurrency>USDT</JackpotCurrency>
          </JackpotAmount>

          {currentLotteryId > 0 && (
            <>
              <Divider />
              
              <StatusBadge $status={lotteryStatus}>
                {getStatusText(lotteryStatus)}
              </StatusBadge>

              {timeLeft > 0 && lotteryStatus === 1 && (
                <CountdownSection>
                  <CountdownLabel>Draw ends in</CountdownLabel>
                  <CountdownGrid>
                    {days > 0 && (
                      <TimeBlock>
                        <TimeValue>{formatTime(days)}</TimeValue>
                        <TimeLabel>Days</TimeLabel>
                      </TimeBlock>
                    )}
                    <TimeBlock>
                      <TimeValue>{formatTime(hours)}</TimeValue>
                      <TimeLabel>Hrs</TimeLabel>
                    </TimeBlock>
                    <TimeBlock>
                      <TimeValue>{formatTime(minutes)}</TimeValue>
                      <TimeLabel>Min</TimeLabel>
                    </TimeBlock>
                    <TimeBlock>
                      <TimeValue>{formatTime(seconds)}</TimeValue>
                      <TimeLabel>Sec</TimeLabel>
                    </TimeBlock>
                  </CountdownGrid>
                </CountdownSection>
              )}

              {lotteryStatus === 2 && (
                <StatusMessage $variant="info">
                  ⏳ <strong>Draw in progress...</strong> Winning numbers are being generated.
                </StatusMessage>
              )}

              {lotteryStatus === 3 && (
                <StatusMessage $variant="success">
                  🎉 <strong>Results available!</strong> Check if you won on the <Link to="/winners">Winners</Link> page.
                </StatusMessage>
              )}

              <InfoRow>
                <InfoItem>
                  <span>Lottery</span>
                  <InfoValue>#{currentLotteryId}</InfoValue>
                </InfoItem>
              </InfoRow>
            </>
          )}

          {currentLotteryId === 0 && (
            <NoLotteryMessage>
              <Divider />
              <NoLotteryTitle>🎰 No Active Lottery</NoLotteryTitle>
              <NoLotteryText>
                Waiting for the operator to start a new round.
              </NoLotteryText>
            </NoLotteryMessage>
          )}
        </JackpotContent>
      </JackpotCard>
    </HeroContainer>
  );
};

export default Hero;
