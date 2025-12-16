import React, { useState, useEffect, useMemo, useCallback } from 'react';
import styled from 'styled-components';
import Card from '../UI/Card';
import Button from '../UI/Button';
import { useLottery } from '../../store';
import { trackPrizeClaim } from '../../utils/analytics';
import logger from '../../utils/logger';

const UserTicketsCard = styled(Card)`
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const CardTitle = styled.h2`
  color: ${({ theme }) => theme.colors.primary};
  margin-top: 0;
  margin-bottom: ${({ theme }) => theme.spacing.md};
  text-align: center;
`;

const TicketItem = styled.div`
  padding: ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
  };
  border-radius: ${({ theme }) => theme.borderRadius.md};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  background-color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'
  };
`;

const TicketHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const TicketId = styled.span`
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primary};
`;

const TicketStatus = styled.span<{ status: 'active' | 'winner' | 'lost' }>`
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: 0.85rem;
  font-weight: 600;
  background-color: ${({ status }) => {
    switch (status) {
      case 'winner': return 'rgba(76, 175, 80, 0.2)';
      case 'lost': return 'rgba(255, 82, 82, 0.2)';
      default: return 'rgba(33, 150, 243, 0.2)';
    }
  }};
  color: ${({ status }) => {
    switch (status) {
      case 'winner': return '#4CAF50';
      case 'lost': return '#FF5252';
      default: return '#2196F3';
    }
  }};
`;

const NumbersGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(40px, 1fr));
  gap: ${({ theme }) => theme.spacing.xs};
  margin: ${({ theme }) => theme.spacing.sm} 0;
  max-width: 300px;
`;

const NumberBall = styled.div<{ isWinning?: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 0.9rem;
  background-color: ${({ theme, isWinning }) =>
    isWinning
      ? theme.colors.yellow
      : theme.colors.primary
  };
  color: ${({ isWinning }) => isWinning ? '#000' : '#FFF'};
  border: ${({ isWinning }) => isWinning ? '2px solid #FFD700' : 'none'};
  animation: ${({ isWinning }) => isWinning ? 'pulse 2s infinite' : 'none'};
  
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.1); }
    100% { transform: scale(1); }
  }
`;

const PrizeAmount = styled.div`
  font-weight: 700;
  color: ${({ theme }) => theme.colors.yellow};
  font-size: 1.1rem;
`;

const ClaimButton = styled(Button)`
  margin-top: ${({ theme }) => theme.spacing.sm};
  width: 100%;
  background: linear-gradient(135deg, #10b981, #059669);
  
  &:hover:not(:disabled) {
    background: linear-gradient(135deg, #059669, #047857);
  }
`;

const StatusMessage = styled.div<{ type: 'success' | 'error' | 'info' }>`
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  text-align: center;
  font-weight: 500;
  background-color: ${({ type }) => {
    switch (type) {
      case 'success': return 'rgba(76, 175, 80, 0.1)';
      case 'error': return 'rgba(255, 82, 82, 0.1)';
      default: return 'rgba(33, 150, 243, 0.1)';
    }
  }};
  border: 1px solid ${({ type }) => {
    switch (type) {
      case 'success': return 'rgba(76, 175, 80, 0.3)';
      case 'error': return 'rgba(255, 82, 82, 0.3)';
      default: return 'rgba(33, 150, 243, 0.3)';
    }
  }};
  color: ${({ type }) => {
    switch (type) {
      case 'success': return '#4CAF50';
      case 'error': return '#FF5252';
      default: return '#2196F3';
    }
  }};
`;

const EmptyState = styled.div`
  text-align: center;
  padding: ${({ theme }) => theme.spacing.xl};
  color: ${({ theme }) => theme.colors.text};
  
  .icon {
    font-size: 3rem;
    margin-bottom: ${({ theme }) => theme.spacing.md};
  }
  
  .message {
    font-size: 1.1rem;
    margin-bottom: ${({ theme }) => theme.spacing.md};
  }
  
  .submessage {
    font-size: 0.9rem;
    opacity: 0.8;
  }
`;

const TabsContainer = styled.div`
  display: flex;
  background: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.04)'};
  padding: 4px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  gap: 4px;
`;

const TabButton = styled.button<{ $active: boolean }>`
  flex: 1;
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ $active, theme }) =>
    $active
      ? theme.colors.gradientPrimary
      : 'transparent'};
  color: ${({ $active, theme }) => ($active ? '#fff' : theme.colors.text)};
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
`;

const HeaderActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  align-items: center;
`;

const TicketMetaGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: ${({ theme }) => theme.spacing.xs};
  margin-top: ${({ theme }) => theme.spacing.sm};
  font-size: 0.85rem;
`;

const MetaItem = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const MetaLabel = styled.span`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.6px;
`;

const MetaValue = styled.span`
  font-weight: 600;
  color: ${({ theme }) => theme.colors.text};
`;

const FiltersBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  align-items: center;
`;

const SearchInput = styled.input`
  flex: 1 1 200px;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
`;

const PageSizeSelect = styled.select`
  border-radius: ${({ theme }) => theme.borderRadius.md};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
`;

const PaginationBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.md};
`;

const PaginationButtons = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const PageButton = styled(Button)`
  min-width: 90px;
`;

const PaginationInfo = styled.span`
  font-size: 0.85rem;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

interface UserTicket {
  id: string;
  numbers: number[];
  purchaseDate: string;
  status: 'active' | 'winner' | 'lost';
  prizeAmount?: number;
  winningNumbers?: number[];
  claimed?: boolean;
  matchCount?: number;
}

// Los datos reales vienen del hook useLottery

const UserTickets: React.FC = () => {
  const {
    userTickets: lotteryTickets,
    loading: lotteryLoading,
    loadUserTickets,
    claimPrize,
    claimMultiplePrizes,
    currentLotteryId,
    checkTicketWinnings,
    lotteryStatus,
  } = useLottery();

  const [loading, setLoading] = useState(false);
  const [claimingTicketId, setClaimingTicketId] = useState<string | null>(null);
  const [claimStatus, setClaimStatus] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'winners' | 'history'>('active');
  const [claimAllLoading, setClaimAllLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadUserTickets();
  }, [loadUserTickets]);

  // Convert lottery tickets to display format
  // IMPORTANT: Only mark as 'lost' if lottery is Claimable (status 3)
  // If lottery is still Open (1) or Close (2), mark as 'active'
  const tickets: UserTicket[] = lotteryTickets.map(ticket => {
    const isWinner = ticket.isWinner === true;
    const prizeAmount = typeof ticket.prizeAmount === 'string' 
      ? parseFloat(ticket.prizeAmount) 
      : (ticket.prizeAmount || 0);
    const matchCount = ticket.matchingDigits || (ticket.winningTier !== undefined ? ticket.winningTier + 1 : 0);
    
    return {
      id: ticket.id,
      numbers: ticket.numbers || [],
      purchaseDate: ticket.purchaseDate || '',
      // Check lottery status before marking as lost
      status: isWinner && prizeAmount > 0
        ? 'winner'
        : (lotteryStatus === 3) // Only mark as lost if lottery is Claimable
          ? 'lost'
          : 'active', // Otherwise mark as active (lottery still ongoing)
      prizeAmount: isWinner && prizeAmount > 0 ? prizeAmount : undefined,
      winningNumbers: ticket.winningNumbers || undefined, // Use the winning numbers from the ticket
      claimed: ticket.claimed || false,
      matchCount: matchCount,
    };
  });

  const pendingWinnerTickets = useMemo(
    () =>
      lotteryTickets.filter(
        (ticket) =>
          ticket.isWinner &&
          !ticket.claimed &&
          Number(ticket.prizeAmount || 0) > 0
      ),
    [lotteryTickets]
  );

  const filteredTickets = useMemo(() => {
    let subset: UserTicket[] = [];
    switch (activeTab) {
      case 'winners':
        subset = tickets.filter((ticket) => ticket.status === 'winner');
        break;
      case 'history':
        subset = tickets.filter((ticket) => ticket.status === 'lost');
        break;
      default:
        subset = tickets.filter((ticket) => ticket.status === 'active');
        break;
    }

    if (!searchTerm.trim()) return subset;
    const query = searchTerm.trim().toLowerCase();
    return subset.filter(
      (ticket) =>
        ticket.id.toLowerCase().includes(query) ||
        ticket.numbers.join('').includes(query)
    );
  }, [activeTab, tickets, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm, pageSize, tickets.length]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
  const paginatedTickets = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, currentPage, pageSize]);

  const pageStart = filteredTickets.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const pageEnd = Math.min(filteredTickets.length, pageStart + pageSize - 1);

  const emptyCopy: Record<typeof activeTab, { icon: string; message: string }> = {
    active: { icon: '🕒', message: 'No active tickets right now.' },
    winners: { icon: '🏆', message: 'No winning tickets waiting.' },
    history: { icon: '📜', message: 'History will appear after each draw.' },
  };

  const ticketCounts = useMemo(
    () => ({
      active: tickets.filter((ticket) => ticket.status === 'active').length,
      winners: tickets.filter((ticket) => ticket.status === 'winner').length,
      history: tickets.filter((ticket) => ticket.status === 'lost').length,
    }),
    [tickets]
  );

  const handleRefresh = async () => {
    setLoading(true);
    setClaimStatus(null);
    try {
      await loadUserTickets();
    } finally {
      setLoading(false);
    }
  };

  const handleClaimAllWinners = useCallback(async () => {
    if (!pendingWinnerTickets.length) return;
    setClaimStatus(null);
    setClaimAllLoading(true);
    try {
      await claimMultiplePrizes(pendingWinnerTickets);
      setClaimStatus({
        message: 'All winning tickets claimed successfully',
        type: 'success',
      });
      setTimeout(() => {
        handleRefresh();
      }, 1500);
    } catch (error: any) {
      logger.error('Error claiming all prizes:', error);
      setClaimStatus({
        message: error?.message || 'Error claiming prizes',
        type: 'error',
      });
    } finally {
      setClaimAllLoading(false);
    }
  }, [pendingWinnerTickets, claimMultiplePrizes, handleRefresh]);

  const handleClaimPrize = async (ticketId: string) => {
    setClaimingTicketId(ticketId);
    setClaimStatus(null);

    try {
      logger.info('Attempting to claim prize for ticket', { ticketId });
      const startTime = Date.now();

      // Find ticket before claiming to get bracket
      const ticket = tickets.find(t => t.id === ticketId);
      let bracket = 0;

      try {
        if (ticket) {
          const res = await checkTicketWinnings(ticket.numbers, currentLotteryId);
          bracket = res.bracket;
        }
      } catch (error) {
        logger.warn('Error checking ticket winnings for bracket', { ticketId, error });
      }

      // Claim prize
      const result = await claimPrize(parseInt(ticketId), bracket);
      const claimTime = Date.now() - startTime;

      // Track successful claim with correct parameters
      if (ticket?.prizeAmount) {
        trackPrizeClaim(
          ticketId,
          ticket.prizeAmount.toString()
        );

        logger.info('Prize claimed successfully', {
          ticketId,
          prizeAmount: ticket.prizeAmount,
          claimTime,
          transactionHash: result
        });
      }

      setClaimStatus({
        message: `Prize claimed successfully! Transaction: ${result.slice(0, 10)}...`,
        type: 'success'
      });

      // Refresh tickets after claiming
      setTimeout(() => {
        handleRefresh();
      }, 2000);

    } catch (error: any) {
      logger.error('Error claiming prize:', error);

      let errorMessage = 'Error claiming prize';

      if (error.message?.includes('Prize already claimed')) {
        errorMessage = 'This prize has already been claimed';
      } else if (error.message?.includes('No prize to claim')) {
        errorMessage = 'This ticket does not have a prize to claim';
      } else if (error.message?.includes('deadline has passed')) {
        errorMessage = 'The deadline to claim this prize has expired (90 days)';
      } else if (error.message?.includes('Not ticket owner')) {
        errorMessage = 'You are not the owner of this ticket';
      } else if (error.message?.includes('User rejected')) {
        errorMessage = 'Transaction cancelled by the user';
      } else if (error.message) {
        errorMessage = error.message;
      }

      setClaimStatus({
        message: errorMessage,
        type: 'error'
      });
    } finally {
      setClaimingTicketId(null);
    }
  };

  // Check if a digit at position matches the winning number at same position
  // For "Match first X" logic - only first matchCount digits are highlighted
  const isWinningDigit = (
    ticketNumbers: number[],
    digitIndex: number,
    winningNumbers?: number[],
    matchCount?: number
  ) => {
    if (!winningNumbers || !matchCount || matchCount === 0) return false;
    // Only highlight if this digit is within the matching range (first X digits)
    // AND it matches the winning digit at the same position
    return digitIndex < matchCount && 
           ticketNumbers[digitIndex] === winningNumbers[digitIndex];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (tickets.length === 0) {
    return (
      <UserTicketsCard>
        <CardTitle>🎫 My Tickets</CardTitle>
        <EmptyState>
          <div className="icon">🎟️</div>
          <div className="message">You don't have any tickets yet</div>
          <div className="submessage">
            Buy your first ticket to participate in the draw!
          </div>
        </EmptyState>
      </UserTicketsCard>
    );
  }

  return (
    <UserTicketsCard>
      <CardTitle style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span>🎫 My Tickets ({tickets.length})</span>
        <HeaderActions>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            loading={loading || lotteryLoading}
          >
            🔄 Update
          </Button>
        </HeaderActions>
      </CardTitle>

      <TabsContainer>
        {(['active', 'winners', 'history'] as const).map((tab) => (
          <TabButton key={tab} $active={activeTab === tab} onClick={() => setActiveTab(tab)}>
            {tab === 'active' && `Active (${ticketCounts.active})`}
            {tab === 'winners' && `Winners (${ticketCounts.winners})`}
            {tab === 'history' && `History (${ticketCounts.history})`}
          </TabButton>
        ))}
      </TabsContainer>

      <FiltersBar>
        <SearchInput
          placeholder="Search by ticket ID or numbers..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        <PageSizeSelect value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
          <option value={25}>25 / page</option>
          <option value={50}>50 / page</option>
          <option value={100}>100 / page</option>
        </PageSizeSelect>
      </FiltersBar>

      {activeTab === 'winners' && pendingWinnerTickets.length > 0 && (
        <Button
          variant="primary"
          size="sm"
          fullWidth
          onClick={handleClaimAllWinners}
          loading={claimAllLoading}
          style={{ marginBottom: '12px' }}
        >
          {claimAllLoading ? 'Claiming all winners...' : `Claim all (${pendingWinnerTickets.length})`}
        </Button>
      )}

      {claimStatus && (
        <StatusMessage type={claimStatus.type}>
          {claimStatus.message}
        </StatusMessage>
      )}

      {filteredTickets.length === 0 ? (
        <EmptyState>
          <div className="icon">{emptyCopy[activeTab].icon}</div>
          <div className="message">{emptyCopy[activeTab].message}</div>
        </EmptyState>
      ) : (
        paginatedTickets.map((ticket) => (
        <TicketItem key={ticket.id}>
          <TicketHeader>
            <TicketId>#{ticket.id}</TicketId>
            <TicketStatus status={ticket.status}>
              {ticket.status === 'winner' && '🏆 Winner'}
              {ticket.status === 'lost' && '❌ No winner'}
              {ticket.status === 'active' && '⏳ Active'}
            </TicketStatus>
          </TicketHeader>

          <NumbersGrid>
            {ticket.numbers.map((number, index) => (
              <NumberBall
                key={index}
                isWinning={isWinningDigit(
                  ticket.numbers,
                  index,
                  ticket.winningNumbers,
                  ticket.matchCount
                )}
              >
                {number}
              </NumberBall>
            ))}
          </NumbersGrid>

          <TicketMetaGrid>
            <MetaItem>
              <MetaLabel>Purchased</MetaLabel>
              <MetaValue>{formatDate(ticket.purchaseDate)}</MetaValue>
            </MetaItem>
            <MetaItem>
              <MetaLabel>Matches</MetaLabel>
              <MetaValue>{ticket.matchCount || 0} digits</MetaValue>
            </MetaItem>
            {ticket.prizeAmount && (
              <MetaItem>
                <MetaLabel>Prize</MetaLabel>
                <MetaValue>{ticket.prizeAmount.toFixed(2)} USDT</MetaValue>
              </MetaItem>
            )}
          </TicketMetaGrid>

          {ticket.status === 'winner' && !ticket.claimed && ticket.prizeAmount && ticket.prizeAmount > 0 && (
            <ClaimButton
              variant="primary"
              size="sm"
              onClick={() => handleClaimPrize(ticket.id)}
              loading={claimingTicketId === ticket.id}
              disabled={claimingTicketId !== null || claimAllLoading}
            >
              {claimingTicketId === ticket.id ? '🔄 Claiming...' : `🏆 Claim ${ticket.prizeAmount.toFixed(2)} USDT`}
            </ClaimButton>
          )}

          {ticket.status === 'winner' && ticket.claimed && (
            <div style={{
              marginTop: '12px',
              padding: '8px',
              textAlign: 'center',
              background: 'rgba(76, 175, 80, 0.1)',
              borderRadius: '8px',
              border: '1px solid rgba(76, 175, 80, 0.3)',
              color: '#4CAF50',
              fontSize: '0.9rem',
              fontWeight: 600
            }}>
              ✅ Prize Claimed
            </div>
          )}
        </TicketItem>
      )))}

      {filteredTickets.length > 0 && (
        <PaginationBar>
          <PaginationInfo>
            Showing {pageStart === 0 ? 0 : `${pageStart}-${pageEnd}`} of {filteredTickets.length}
          </PaginationInfo>
          <PaginationButtons>
            <PageButton
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </PageButton>
            <PageButton
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </PageButton>
          </PaginationButtons>
        </PaginationBar>
      )}

      <div
        style={{
          textAlign: 'center',
          marginTop: '20px',
          padding: '15px',
          backgroundColor: 'rgba(33, 150, 243, 0.1)',
          borderRadius: '8px',
          border: '1px solid rgba(33, 150, 243, 0.2)',
        }}
      >
        💡 The tickets are checked automatically after each draw
      </div>
    </UserTicketsCard>
  );
};

export default UserTickets;