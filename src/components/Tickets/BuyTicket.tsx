/**
 * BuyTicket - Simplified ticket purchase component (PancakeSwap style)
 * Single CTA that opens the QuickBuy modal
 */

import React, { useState, useEffect, useCallback } from 'react';
import styled, { keyframes } from 'styled-components';
import Card from '../UI/Card';
import Button from '../UI/Button';
import QuickBuyModal from './QuickBuyModal';
import { useWeb3 } from '../../hooks';
import { useLottery } from '../../store';
import { trackTicketPurchase, trackError } from '../../utils/analytics';
import { getUserFriendlyError, isRetryableError, getErrorSeverity } from '../../utils/contractErrors';
import logger from '../../utils/logger';

const float = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
`;

const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

const BuyTicketCard = styled(Card)`
  width: 100%;
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'linear-gradient(135deg, #1a1d2e 0%, #252a3d 100%)'
      : 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)'};
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'};
  overflow: hidden;
  position: relative;
`;

const GlowEffect = styled.div`
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(
    circle at center,
    ${({ theme }) => theme.colors.primary}15 0%,
    transparent 50%
  );
  pointer-events: none;
`;

const Content = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: ${({ theme }) => theme.spacing.xl} ${({ theme }) => theme.spacing.lg};
`;

const TicketEmoji = styled.div`
  font-size: 4rem;
  margin-bottom: ${({ theme }) => theme.spacing.md};
  animation: ${float} 3s ease-in-out infinite;
`;

const Title = styled.h2`
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.75rem;
  font-weight: 800;
  margin: 0 0 ${({ theme }) => theme.spacing.sm} 0;
  
  @media (max-width: 480px) {
    font-size: 1.5rem;
  }
`;

const Subtitle = styled.p`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 1rem;
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
  max-width: 400px;
`;

const PriceTag = styled.div`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.xl}`};
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'rgba(255,255,255,0.05)'
      : 'rgba(0,0,0,0.04)'};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'};
`;

const PriceLabel = styled.span`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.9rem;
`;

const PriceValue = styled.span`
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.5rem;
  font-weight: 800;
`;

const PriceCurrency = styled.span`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.9rem;
`;

const BalanceRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'rgba(16, 185, 129, 0.1)'
      : 'rgba(16, 185, 129, 0.08)'};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  border: 1px solid rgba(16, 185, 129, 0.2);
`;

const BalanceLabel = styled.span`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.85rem;
`;

const BalanceValue = styled.span`
  color: #10b981;
  font-weight: 700;
  font-size: 0.95rem;
`;

const BuyButton = styled(Button)`
  min-width: 280px;
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.xxl}`};
  font-size: 1.1rem;
  font-weight: 700;
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.colors.primary},
    ${({ theme }) => theme.colors.primary}dd,
    ${({ theme }) => theme.colors.primary}
  );
  background-size: 200% 100%;
  animation: ${shimmer} 3s linear infinite;
  border: none;
  box-shadow: 0 4px 20px ${({ theme }) => theme.colors.primary}40;
  
  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 6px 30px ${({ theme }) => theme.colors.primary}50;
  }
  
  &:disabled {
    animation: none;
  }
  
  @media (max-width: 480px) {
    min-width: 100%;
  }
`;

const InfoRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.lg};
  margin-top: ${({ theme }) => theme.spacing.lg};
  padding-top: ${({ theme }) => theme.spacing.lg};
  border-top: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'};
`;

const InfoItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.85rem;
`;

const InfoIcon = styled.span`
  font-size: 1rem;
`;

const DiscountBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
  font-size: 0.75rem;
  font-weight: 700;
  border-radius: 20px;
  margin-left: ${({ theme }) => theme.spacing.sm};
`;

const StatusMessage = styled.div<{ $type?: 'error' | 'success' | 'info' }>`
  margin-top: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: 0.85rem;
  text-align: center;
  background: ${({ $type }) => {
    switch ($type) {
      case 'error': return 'rgba(239, 68, 68, 0.1)';
      case 'success': return 'rgba(16, 185, 129, 0.1)';
      default: return 'rgba(59, 130, 246, 0.1)';
    }
  }};
  color: ${({ $type }) => {
    switch ($type) {
      case 'error': return '#ef4444';
      case 'success': return '#10b981';
      default: return '#3b82f6';
    }
  }};
  border: 1px solid ${({ $type }) => {
    switch ($type) {
      case 'error': return 'rgba(239, 68, 68, 0.2)';
      case 'success': return 'rgba(16, 185, 129, 0.2)';
      default: return 'rgba(59, 130, 246, 0.2)';
    }
  }};
`;

const BuyTicket: React.FC = () => {
  const { account, isWalletConnected, connectWallet } = useWeb3();
  const {
    ticketPrice,
    usdtBalance,
    loading: lotteryLoading,
    buyTicket,
    buyMultipleTickets,
    calculateDiscount,
    getContractLimits,
  } = useLottery();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null);
  const [maxTickets, setMaxTickets] = useState(100);

  const ticketPriceNum = Math.max(0, parseFloat(ticketPrice || '5') || 5);
  const usdtBalanceNum = Math.max(0, parseFloat(usdtBalance || '0') || 0);
  const isConnected = isWalletConnected && !!account;

  // Load contract limits
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const limits = await getContractLimits();
        if (mounted && limits) {
          setMaxTickets(limits.maxTicketsPerPurchase || 100);
        }
      } catch (error) {
        logger.warn('Failed to load contract limits', error);
      }
    })();
    return () => { mounted = false; };
  }, [getContractLimits]);

  // Clear status message after delay
  useEffect(() => {
    if (statusMessage) {
      const timer = setTimeout(
        () => setStatusMessage(null),
        statusMessage.type === 'success' ? 3000 : 5000
      );
      return () => clearTimeout(timer);
    }
  }, [statusMessage]);

  const handleConnectWallet = async () => {
    try {
      setLoading(true);
      await connectWallet();
    } catch (error: any) {
      setStatusMessage({
        message: error.message || 'Error connecting wallet',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBuyTickets = useCallback(async (ticketNumbers: number[][]) => {
    if (!isConnected) {
      await handleConnectWallet();
      return;
    }

    try {
      setLoading(true);
      setStatusMessage({ message: 'Processing purchase...', type: 'info' });

      if (ticketNumbers.length === 1) {
        await buyTicket(ticketNumbers[0]);
      } else {
        await buyMultipleTickets(ticketNumbers);
      }

      const discount = await calculateDiscount(ticketNumbers.length);
      trackTicketPurchase(ticketNumbers.length, (ticketNumbers.length * ticketPriceNum).toFixed(2), discount || 0);
      
      setStatusMessage({
        message: `🎉 ${ticketNumbers.length} ticket${ticketNumbers.length > 1 ? 's' : ''} purchased successfully!`,
        type: 'success',
      });
    } catch (error: any) {
      const userMessage = getUserFriendlyError(error);
      const retryable = isRetryableError(error);
      const severity = getErrorSeverity(error);

      logger.error('Error buying tickets', { error: error.message, severity });
      trackError('buy_tickets', userMessage, {
        count: ticketNumbers.length,
        severity,
        retryable,
      });

      setStatusMessage({ message: userMessage, type: 'error' });
      throw error;
    } finally {
      setLoading(false);
    }
  }, [isConnected, buyTicket, buyMultipleTickets, calculateDiscount, ticketPriceNum]);

  const handleButtonClick = () => {
    if (isConnected) {
      setIsModalOpen(true);
    } else {
      handleConnectWallet();
    }
  };

  return (
    <>
      <BuyTicketCard>
        <GlowEffect />
        <Content>
          <TicketEmoji>🎫</TicketEmoji>
          
          <Title>Get Your Tickets Now!</Title>
          <Subtitle>
            Pick your lucky numbers and win big. Match more digits from left to right for bigger prizes!
          </Subtitle>

          <PriceTag>
            <PriceLabel>Price:</PriceLabel>
            <PriceValue>{ticketPriceNum.toFixed(2)}</PriceValue>
            <PriceCurrency>USDT / ticket</PriceCurrency>
          </PriceTag>

          {isConnected && (
            <BalanceRow>
              <BalanceLabel>Your balance:</BalanceLabel>
              <BalanceValue>{usdtBalanceNum.toFixed(2)} USDT</BalanceValue>
            </BalanceRow>
          )}

          <BuyButton
            variant="primary"
            size="lg"
            onClick={handleButtonClick}
            loading={loading || lotteryLoading}
            disabled={loading || lotteryLoading}
          >
            {isConnected ? '🎟️ Buy Tickets' : '🔗 Connect Wallet'}
          </BuyButton>

          {statusMessage && (
            <StatusMessage $type={statusMessage.type}>
              {statusMessage.message}
            </StatusMessage>
          )}

          <InfoRow>
            <InfoItem>
              <InfoIcon>💰</InfoIcon>
              <span>Bulk discount up to 4.95%</span>
              <DiscountBadge>SAVE</DiscountBadge>
            </InfoItem>
            <InfoItem>
              <InfoIcon>🎲</InfoIcon>
              <span>Random or custom numbers</span>
            </InfoItem>
            <InfoItem>
              <InfoIcon>⚡</InfoIcon>
              <span>Instant purchase</span>
            </InfoItem>
          </InfoRow>
        </Content>
      </BuyTicketCard>

      <QuickBuyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        ticketPrice={ticketPriceNum}
        maxTickets={maxTickets}
        discountPercent={0}
        usdtBalance={usdtBalanceNum}
        onBuy={handleBuyTickets}
        calculateDiscount={calculateDiscount}
      />
    </>
  );
};

export default BuyTicket;
