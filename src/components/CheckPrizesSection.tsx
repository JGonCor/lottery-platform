/**
 * Check Prizes Section Component
 * Section for users to check their prizes and claim them
 */

import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import Card from './UI/Card';
import Button from './UI/Button';
import { useWeb3 } from '../hooks/useWeb3';
import { useLottery } from '../hooks/useLottery';

const PrizesCard = styled(Card)``;

const Title = styled.h3`
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.25rem;
  font-weight: 700;
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
  text-align: center;
`;

const Description = styled.p`
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.95rem;
  text-align: center;
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
  line-height: 1.6;
`;

const TicketsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  max-height: 400px;
  overflow-y: auto;
  
  /* Custom scrollbar */
  &::-webkit-scrollbar {
    width: 8px;
  }
  
  &::-webkit-scrollbar-track {
    background: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'};
    border-radius: 4px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.primary};
    border-radius: 4px;
  }
`;

const TicketItem = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.15), rgba(16, 185, 129, 0.1))'
      : 'linear-gradient(135deg, rgba(34, 197, 94, 0.1), rgba(16, 185, 129, 0.05))'};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  border: 1px solid rgba(34, 197, 94, 0.3);
`;

const TicketHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const TicketLotteryInfo = styled.div`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.secondary};
  font-weight: 600;
`;

const PrizeAmount = styled.div`
  font-size: 1rem;
  font-weight: 700;
  color: #22c55e;
`;

const TicketDetails = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing.xs};
  font-size: 0.875rem;
`;

const DetailRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const DetailLabel = styled.span`
  color: ${({ theme }) => theme.colors.secondary};
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const DetailValue = styled.span`
  color: ${({ theme }) => theme.colors.text};
  font-weight: 600;
`;

const NumbersDisplay = styled.div`
  display: flex;
  gap: 4px;
  margin-top: ${({ theme }) => theme.spacing.xs};
`;

const NumberBall = styled.div<{ $isMatching?: boolean }>`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
  background: ${({ $isMatching, theme }) =>
    $isMatching
      ? 'linear-gradient(135deg, #22c55e, #16a34a)'
      : theme.mode === 'dark'
        ? 'rgba(255, 255, 255, 0.1)'
        : 'rgba(0, 0, 0, 0.1)'};
  color: ${({ $isMatching }) => ($isMatching ? '#fff' : '#6b7280')};
  border: 2px solid ${({ $isMatching }) => ($isMatching ? '#22c55e' : 'transparent')};
`;

const WinningNumbersSection = styled.div`
  margin-top: ${({ theme }) => theme.spacing.sm};
  padding-top: ${({ theme }) => theme.spacing.sm};
  border-top: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'};
`;

const WinningLabel = styled.div`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.secondary};
  margin-bottom: 4px;
`;

const TotalSection = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.md};
  background: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(34, 197, 94, 0.05)'};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  border: 1px solid rgba(34, 197, 94, 0.2);
`;

const TotalLabel = styled.div`
  font-size: 1rem;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primary};
`;

const TotalAmount = styled.div`
  font-size: 1.25rem;
  font-weight: 700;
  color: #22c55e;
`;

const EmptyState = styled.div`
  padding: ${({ theme }) => theme.spacing.xl} ${({ theme }) => theme.spacing.lg};
  text-align: center;
  color: ${({ theme }) => theme.colors.primary};
`;

const EmptyIcon = styled.div`
  font-size: 3rem;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const CheckPrizesSection: React.FC = () => {
  const { isWalletConnected } = useWeb3();
  const {
    unclaimedWinningTickets,
    loading,
    claimMultiplePrizes,
    loadAllUnclaimedWinningTickets,
  } = useLottery();

  const [claiming, setClaiming] = useState(false);

  // Load unclaimed winning tickets when wallet is connected
  useEffect(() => {
    if (isWalletConnected) {
      loadAllUnclaimedWinningTickets();
    }
  }, [isWalletConnected, loadAllUnclaimedWinningTickets]);

  const handleClaimAll = async () => {
    if (unclaimedWinningTickets.length === 0) return;

    setClaiming(true);
    try {
      await claimMultiplePrizes(unclaimedWinningTickets);
      // Success - data will auto-refresh
    } catch (error) {
      console.error('Error claiming all prizes:', error);
      // Error notification would go here
    } finally {
      setClaiming(false);
    }
  };

  // Calculate total prize amount
  const totalPrizeAmount = unclaimedWinningTickets.reduce(
    (sum, ticket) => sum + parseFloat(ticket.prizeAmount || '0'),
    0
  );

  if (!isWalletConnected) {
    return (
      <PrizesCard variant="elevated" padding="lg">
        <Title>🎁 Check your Prizes</Title>
        <EmptyState>
          <EmptyIcon>🔒</EmptyIcon>
          <div>Connect your wallet to see your prizes</div>
        </EmptyState>
      </PrizesCard>
    );
  }

  return (
    <PrizesCard variant="elevated" padding="lg">
      <Title>🎁 Your Unclaimed Prizes</Title>

      <Description>
        All your winning tickets from all lotteries ready to claim
      </Description>

      {unclaimedWinningTickets.length > 0 ? (
        <>
          <TotalSection>
            <TotalLabel>Total Unclaimed Prizes:</TotalLabel>
            <TotalAmount>{totalPrizeAmount.toFixed(2)} USDT</TotalAmount>
          </TotalSection>

          <TicketsList>
            {unclaimedWinningTickets.map((ticket) => (
              <TicketItem key={`${ticket.lotteryId}-${ticket.id}`}>
                <TicketHeader>
                  <TicketLotteryInfo>
                    Lottery #{ticket.lotteryId} • Ticket #{ticket.id}
                  </TicketLotteryInfo>
                  <PrizeAmount>🎉 {ticket.prizeAmount} USDT</PrizeAmount>
                </TicketHeader>

                <TicketDetails>
                  <DetailRow>
                    <DetailLabel>Matches</DetailLabel>
                    <DetailValue>{ticket.matchingDigits} digits</DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>Draw Date</DetailLabel>
                    <DetailValue>{ticket.drawDate}</DetailValue>
                  </DetailRow>
                </TicketDetails>

                <DetailRow>
                  <DetailLabel>Your Numbers</DetailLabel>
                  <NumbersDisplay>
                    {ticket.numbers.map((num, idx) => (
                      <NumberBall
                        key={idx}
                        $isMatching={
                          idx < (ticket.matchingDigits || 0) &&
                          num === ticket.winningNumbers?.[idx]
                        }
                      >
                        {num}
                      </NumberBall>
                    ))}
                  </NumbersDisplay>
                </DetailRow>

                <WinningNumbersSection>
                  <WinningLabel>Winning Numbers (Lottery #{ticket.lotteryId})</WinningLabel>
                  <NumbersDisplay>
                    {ticket.winningNumbers?.map((num, idx) => (
                      <NumberBall key={idx} $isMatching>
                        {num}
                      </NumberBall>
                    ))}
                  </NumbersDisplay>
                </WinningNumbersSection>
              </TicketItem>
            ))}
          </TicketsList>

          <Button
            variant="primary"
            fullWidth
            size="lg"
            loading={claiming || loading}
            onClick={handleClaimAll}
            disabled={claiming || loading}
          >
            {claiming ? 'Claiming All Prizes...' : `Claim All Prizes (${unclaimedWinningTickets.length} tickets)`}
          </Button>
        </>
      ) : (
        <EmptyState>
          <EmptyIcon>🎫</EmptyIcon>
          <div>You have no prizes to claim</div>
          <div style={{ fontSize: '0.875rem', marginTop: '0.5rem', color: '#6b7280' }}>
            Buy tickets in the current lottery to win!
          </div>
        </EmptyState>
      )}
    </PrizesCard>
  );
};

export default CheckPrizesSection;

