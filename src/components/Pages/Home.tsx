import React, { memo, Suspense, lazy, useEffect, useState, useMemo } from 'react';
import styled from 'styled-components';
import { useAppStore } from '../../store';
import type { AppStore } from '../../store/types';
import { useLottery, useWeb3 } from '../../hooks';
import ConnectWalletCTA from '../UI/ConnectWalletCTA';
import NetworkModal from '../UI/NetworkModal';
import { LotterySpinner } from '../UI/LoadingSpinner';
import ErrorBoundary from '../ErrorBoundary/ErrorBoundary';
import { getLotteryBasicData } from '../../utils/contractReaderSimple';
import Card from '../UI/Card';
import Button from '../UI/Button';

// Componentes
import Hero from '../Hero';
import CheckPrizesSection from '../CheckPrizesSection';

// Lazy load components
const BuyTicket = lazy(() => import('../Tickets/BuyTicket'));
const UserTickets = lazy(() => import('../Tickets/UserTickets'));

const PageContainer = styled.div`
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 ${({ theme }) => theme.spacing.md};
  
  @media (min-width: 768px) {
    padding: 0 ${({ theme }) => theme.spacing.lg};
  }
`;

const HeroSection = styled.div`
  width: 100%;
  background: ${({ theme }) => 
    theme.mode === 'dark' 
      ? 'linear-gradient(135deg, rgba(15, 240, 0, 0.08) 0%, rgba(11, 176, 0, 0.03) 100%)'
      : 'linear-gradient(135deg, rgba(15, 240, 0, 0.03) 0%, rgba(11, 176, 0, 0.08) 100%)'
  };
  padding: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  box-shadow: ${({ theme }) => theme.shadows.md};
  
  @media (min-width: 768px) {
    padding: ${({ theme }) => theme.spacing.lg};
  }
`;

const StatusBanner = styled.div<{ $variant: 'info' | 'warning' | 'success' }>`
  width: 100%;
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.lg}`};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  border: 1px solid
    ${({ $variant }) =>
      $variant === 'warning'
        ? 'rgba(245, 158, 11, 0.4)'
        : $variant === 'success'
        ? 'rgba(16, 185, 129, 0.4)'
        : 'rgba(59, 130, 246, 0.4)'};
  background: ${({ $variant }) =>
    $variant === 'warning'
      ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(245, 158, 11, 0.04))'
      : $variant === 'success'
      ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(16, 185, 129, 0.04))'
      : 'linear-gradient(135deg, rgba(59, 130, 246, 0.12), rgba(59, 130, 246, 0.04))'};
`;

const StatusHeading = styled.div`
  font-size: 1rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const StatusDescription = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.secondary};
  font-size: 0.95rem;
  line-height: 1.4;
`;

const BannerActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  flex-wrap: wrap;
`;

const MainContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xl};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const Section = styled.section`
  width: 100%;
`;

const SectionTitle = styled.h3`
  margin: 0 0 ${({ theme }) => theme.spacing.md} 0;
  font-size: 1.1rem;
  color: ${({ theme }) => theme.colors.primary};
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const InsightsCard = styled(Card)`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`;

const InsightRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => `${theme.spacing.sm} 0`};
  border-bottom: 1px solid
    ${({ theme }) =>
      theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'};

  &:last-child {
    border-bottom: none;
  }
`;

const InsightLabel = styled.span`
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.secondary};
`;

const InsightValue = styled.span`
  font-weight: 700;
  font-size: 1rem;
  color: ${({ theme }) => theme.colors.primary};
`;

const LoadingFallback = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 3rem;
  color: ${({ theme }) => theme.colors.primary};
  background: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  min-height: 250px;
  flex-direction: column;
  gap: 1rem;
`;

const LoadingFallbackComponent: React.FC<{ message?: string }> = ({ message }) => (
  <LoadingFallback>
    <LotterySpinner size="large" message={message || "Loading..."} />
  </LoadingFallback>
);

const ModalOverlay = styled.div<{ $isOpen: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  z-index: 9999;
  display: ${({ $isOpen }) => ($isOpen ? 'flex' : 'none')};
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing.md};
  animation: fadeIn 0.2s ease;
  
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`;

const ModalContent = styled.div`
  background: ${({ theme }) => 
    theme.mode === 'dark' ? '#1a1d2e' : '#ffffff'};
  border-radius: 24px;
  max-width: 900px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
  box-shadow: 
    0 0 0 1px ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'},
    0 25px 50px -12px rgba(0, 0, 0, 0.5);
  animation: slideUp 0.3s ease;
  
  @keyframes slideUp {
    from {
      transform: translateY(20px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => `${theme.spacing.lg} ${theme.spacing.xl}`};
  border-bottom: 1px solid ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'};
  position: sticky;
  top: 0;
  background: ${({ theme }) => 
    theme.mode === 'dark' ? '#1a1d2e' : '#ffffff'};
  z-index: 1;
  border-radius: 24px 24px 0 0;
`;

const ModalTitle = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.5rem;
  font-weight: 700;
`;

const CloseButton = styled.button`
  background: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'};
  border: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 1.25rem;
  color: ${({ theme }) => theme.colors.secondary};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  
  &:hover {
    background: ${({ theme }) => 
      theme.mode === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const ModalBody = styled.div`
  padding: ${({ theme }) => theme.spacing.lg};
`;

const Home: React.FC = memo(() => {
  const { active, account, connectWallet, switchToCorrectNetwork, networkInfo } = useWeb3();
  const {
    userTickets,
    unclaimedWinningTickets,
    isApproved,
    refreshData,
    loading: lotteryStateLoading,
  } = useLottery();
  const [showNetworkModal, setShowNetworkModal] = useState(false);
  const [refreshingInsights, setRefreshingInsights] = useState(false);
  const [showTicketsModal, setShowTicketsModal] = useState(false);
  
  const lotteryLoading = useAppStore((state: AppStore) => state.isLoading || false);

  useEffect(() => {
    const checkNetwork = async () => {
      if (active && account) {
        const isCorrect = networkInfo.isCorrectNetwork;
        setShowNetworkModal(!isCorrect);
      } else {
        setShowNetworkModal(false);
      }
    };
    checkNetwork();
  }, [active, account, networkInfo.isCorrectNetwork]);

  useEffect(() => {
    let mounted = true;
    let retryCount = 0;
    const maxRetries = 3;
    let retryTimeout: NodeJS.Timeout | null = null;

    const loadBasicData = async () => {
      if (!mounted) return;
      try {
        await getLotteryBasicData();
      } catch (error) {
        console.error('Error loading basic lottery data:', error);
        if (retryCount < maxRetries && mounted) {
          retryCount++;
          retryTimeout = setTimeout(() => {
            if (mounted) loadBasicData();
          }, 2000 * retryCount);
        }
      }
    };

    loadBasicData();

    return () => {
      mounted = false;
      if (retryTimeout) clearTimeout(retryTimeout);
    };
  }, []);

  const statusConfig = useMemo(() => {
    if (!active || !account) {
      return {
        variant: 'info' as const,
        title: 'Connect your wallet to start playing',
        description: 'Purchase tickets, track your entries and claim prizes once your wallet is connected.',
        actionLabel: 'Connect wallet',
        action: connectWallet,
      };
    }

    if (!networkInfo.isCorrectNetwork) {
      return {
        variant: 'warning' as const,
        title: `Wrong network detected (${networkInfo.currentNetwork})`,
        description: `Switch to ${networkInfo.targetNetwork} to continue buying tickets and checking your prizes.`,
        actionLabel: 'Switch network',
        action: async () => {
          try {
            await switchToCorrectNetwork();
          } catch (error) {
            console.error('Failed to switch network:', error);
          }
        },
      };
    }

    if (unclaimedWinningTickets.length > 0) {
      return {
        variant: 'success' as const,
        title: `You have ${unclaimedWinningTickets.length} prize${unclaimedWinningTickets.length > 1 ? 's' : ''} waiting`,
        description: 'Review your winning tickets and claim all rewards in a single transaction.',
        actionLabel: 'Claim prizes',
        action: () => {
          const el = document.getElementById('prizes-section');
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        },
      };
    }

    return null;
  }, [
    active,
    account,
    connectWallet,
    networkInfo.currentNetwork,
    networkInfo.targetNetwork,
    networkInfo.isCorrectNetwork,
    switchToCorrectNetwork,
    isApproved,
    unclaimedWinningTickets.length,
  ]);

  const totalTickets = userTickets.length;
  const pendingClaims = unclaimedWinningTickets.length;

  const handleRefreshInsights = async () => {
    try {
      setRefreshingInsights(true);
      await refreshData();
    } finally {
      setRefreshingInsights(false);
    }
  };

  return (
    <ErrorBoundary>
      <PageContainer>
        {statusConfig && (
          <StatusBanner $variant={statusConfig.variant}>
            <StatusHeading>
              {statusConfig.variant === 'warning' && '⚠️'}
              {statusConfig.variant === 'success' && '✅'}
              {statusConfig.variant === 'info' && 'ℹ️'}
              {statusConfig.title}
            </StatusHeading>
            <StatusDescription>{statusConfig.description}</StatusDescription>
            {statusConfig.action && statusConfig.actionLabel && (
              <BannerActions>
                <Button
                  variant={statusConfig.variant === 'warning' ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={statusConfig.action}
                >
                  {statusConfig.actionLabel}
                </Button>
              </BannerActions>
            )}
          </StatusBanner>
        )}

        <HeroSection>
          <Hero />
        </HeroSection>

        <MainContent>
          {/* Buy Tickets Section */}
          <Section id="purchase-section">
            <Suspense fallback={<LoadingFallbackComponent message="Loading purchase form..." />}>
              <BuyTicket />
            </Suspense>
          </Section>

          {/* Personal Insights Section */}
          {active && account && (
            <Section>
              <SectionTitle>
                📊 Your Stats
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRefreshInsights}
                  loading={refreshingInsights || lotteryStateLoading}
                >
                  Refresh
                </Button>
              </SectionTitle>
              <InsightsCard padding="lg" variant="flat">
                <InsightRow>
                  <InsightLabel>Total tickets</InsightLabel>
                  <InsightValue>{totalTickets}</InsightValue>
                </InsightRow>
                <InsightRow>
                  <InsightLabel>Pending claims</InsightLabel>
                  <InsightValue>{pendingClaims}</InsightValue>
                </InsightRow>
                <InsightRow>
                  <InsightLabel>Wallet status</InsightLabel>
                  <InsightValue>
                    {networkInfo.isCorrectNetwork ? '✅ Connected' : '⚠️ Wrong network'}
                  </InsightValue>
                </InsightRow>
                <div style={{ marginTop: '16px' }}>
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    onClick={() => setShowTicketsModal(true)}
                  >
                    🎫 View My Tickets
                  </Button>
                </div>
              </InsightsCard>
            </Section>
          )}

          {/* Prizes Section */}
          <Section id="prizes-section">
            <CheckPrizesSection />
          </Section>
        </MainContent>
      </PageContainer>

      {showNetworkModal && (
        <NetworkModal
          isOpen={showNetworkModal}
          onClose={() => setShowNetworkModal(false)}
          currentNetwork={networkInfo.currentNetwork}
          targetNetwork={networkInfo.targetNetwork}
          onSwitchNetwork={async () => {
            try {
              await switchToCorrectNetwork();
              setShowNetworkModal(false);
            } catch (error) {
              console.error('Failed to switch network:', error);
            }
          }}
        />
      )}

      <ModalOverlay 
        $isOpen={showTicketsModal} 
        onClick={() => setShowTicketsModal(false)}
      >
        <ModalContent onClick={(e) => e.stopPropagation()}>
          <ModalHeader>
            <ModalTitle>🎫 My Tickets</ModalTitle>
            <CloseButton onClick={() => setShowTicketsModal(false)}>
              ✕
            </CloseButton>
          </ModalHeader>
          <ModalBody>
            {active && account ? (
              <Suspense fallback={<LoadingFallbackComponent message="Loading your tickets..." />}>
                <UserTickets />
              </Suspense>
            ) : (
              <ConnectWalletCTA
                title="Connect your wallet"
                description="Connect your wallet to view your tickets and claim your prizes."
                onConnect={connectWallet}
              />
            )}
          </ModalBody>
        </ModalContent>
      </ModalOverlay>
    </ErrorBoundary>
  );
});

Home.displayName = 'Home';

export default Home;
