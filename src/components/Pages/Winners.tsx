import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import styled from 'styled-components';
import Card from '../UI/Card';
import Button from '../UI/Button';
import { LotterySpinner } from '../UI/LoadingSpinner';
import { getWinnersData, WinnerData } from '../../utils/winnersDataService';
import { useWeb3 } from '../../hooks';
import { useLottery } from '../../hooks';
import ConnectWalletCTA from '../UI/ConnectWalletCTA';
import logger from '../../utils/logger';

// Usar la interfaz del servicio
type WinnerRound = WinnerData;

// Componentes estilizados
const WinnersContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing.md};
`;

const PageTitle = styled.h1`
  color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  text-align: center;
  font-size: 2.5rem;
  font-weight: 700;
  
  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const MainRoundCard = styled(Card)`
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  overflow: hidden;
  position: relative;
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)'
      : 'linear-gradient(135deg, rgba(0, 0, 0, 0.02) 0%, rgba(0, 0, 0, 0.05) 100%)'
  };
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
  };
  box-shadow: ${({ theme }) => theme.shadows.lg};
`;

const RoundHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'rgba(255, 255, 255, 0.03)'
      : 'rgba(0, 0, 0, 0.03)'
  };
  border-bottom: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
  };
  
  @media (max-width: 768px) {
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing.md};
    text-align: center;
  }
`;

const RoundTitleSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const RoundTitle = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.8rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  
  @media (max-width: 768px) {
    font-size: 1.5rem;
    justify-content: center;
  }
`;

const RoundNumber = styled.span`
  font-weight: 700;
  background: ${({ theme }) => theme.colors.primary};
  color: white;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: 0.9em;
`;

const RoundDate = styled.div`
  font-size: 0.95rem;
  color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'
  };
  font-weight: 500;
`;

const Navigation = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  align-items: center;
`;

const NavButton = styled.button`
  background: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'
  };
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'
  };
  cursor: pointer;
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.primary};
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  transition: all 0.2s ease;
  font-weight: 600;
  
  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.primary};
    color: white;
    transform: translateY(-1px);
    box-shadow: ${({ theme }) => theme.shadows.md};
  }
  
  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    transform: none;
  }
`;

const LatestTag = styled.div`
  position: absolute;
  top: 0;
  right: 0;
  width: 100px;
  height: 100px;
  overflow: hidden;
  z-index: 10;
  pointer-events: none;
  
  &::before {
    content: 'Latest';
    position: absolute;
    top: 18px;
    right: -28px;
    width: 120px;
    padding: 6px 0;
    background: linear-gradient(135deg, #a855f7, #7c3aed);
    color: white;
    font-size: 0.7rem;
    font-weight: 700;
    text-align: center;
    text-transform: uppercase;
    letter-spacing: 1px;
    transform: rotate(45deg);
    box-shadow: 0 2px 8px rgba(168, 85, 247, 0.4);
  }
`;

const RoundCard = styled(Card)`
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  overflow: hidden;
  position: relative;
`;

const WinningNumbersSection = styled.div`
  padding: ${({ theme }) => theme.spacing.xl};
  text-align: center;
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'rgba(255, 255, 255, 0.02)'
      : 'rgba(0, 0, 0, 0.02)'
  };
`;

const WinningNumbersTitle = styled.h3`
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.4rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const NumbersContainer = styled.div`
  display: flex;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md};
  margin: ${({ theme }) => theme.spacing.xl} 0;
  flex-wrap: wrap;
  
  @media (max-width: 768px) {
    gap: ${({ theme }) => theme.spacing.sm};
  }
`;

const NumberBall = styled.div<{ number: number; size?: 'small' | 'medium' | 'large' }>`
  width: ${({ size }) => {
    switch (size) {
      case 'small': return '45px';
      case 'large': return '70px';
      default: return '60px';
    }
  }};
  height: ${({ size }) => {
    switch (size) {
      case 'small': return '45px';
      case 'large': return '70px';
      default: return '60px';
    }
  }};
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: ${({ size }) => {
    switch (size) {
      case 'small': return '1.1rem';
      case 'large': return '1.8rem';
      default: return '1.5rem';
    }
  }};
  font-weight: 700;
  color: white;
  background: ${({ number }) => {
    // Colores específicos basados en la imagen
    const colors = [
      '#e91e63', // Rosa/Magenta - número 1
      '#9c27b0', // Púrpura - número 5  
      '#2196f3', // Azul - número 2
      '#4caf50', // Verde - número 3
      '#ff9800', // Naranja - número 4
      '#f44336', // Rojo - número 7
    ];
    return colors[(number - 1) % colors.length];
  }};
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
  border: 3px solid rgba(255, 255, 255, 0.2);
  position: relative;
  transition: transform 0.2s ease;
  
  &:hover {
    transform: scale(1.05);
  }
  
  &::before {
    content: '';
    position: absolute;
    top: 15%;
    left: 20%;
    width: 25%;
    height: 25%;
    background: rgba(255, 255, 255, 0.5);
    border-radius: 50%;
    filter: blur(3px);
  }
  
  @media (max-width: 768px) {
    width: ${({ size }) => {
    switch (size) {
      case 'small': return '40px';
      case 'large': return '55px';
      default: return '50px';
    }
  }};
    height: ${({ size }) => {
    switch (size) {
      case 'small': return '40px';
      case 'large': return '55px';
      default: return '50px';
    }
  }};
    font-size: ${({ size }) => {
    switch (size) {
      case 'small': return '1rem';
      case 'large': return '1.4rem';
      default: return '1.2rem';
    }
  }};
  }
`;

const PrizePoolSection = styled.div`
  display: grid;
  grid-template-columns: 1fr 2fr;
  padding: ${({ theme }) => theme.spacing.xl};
  gap: ${({ theme }) => theme.spacing.xl};
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'rgba(255, 255, 255, 0.02)'
      : 'rgba(0, 0, 0, 0.02)'
  };
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: ${({ theme }) => theme.spacing.lg};
  }
`;

const PrizePoolInfo = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
`;

const PrizePoolTitle = styled.h3`
  margin: 0 0 ${({ theme }) => theme.spacing.md} 0;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.3rem;
  font-weight: 600;
`;

const PrizeAmount = styled.div`
  font-size: 2.5rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
  
  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const TokenAmount = styled.div`
  font-size: 1.1rem;
  color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)'
  };
  font-weight: 500;
`;

const MatchingRules = styled.div`
  font-size: 0.95rem;
  line-height: 1.6;
  color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)'
  };
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  font-weight: 500;
`;

const MatchingTable = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: ${({ theme }) => theme.spacing.md};
  
  @media (max-width: 768px) {
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: ${({ theme }) => theme.spacing.sm};
  }
`;

const MatchingItem = styled.div`
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%)'
      : 'linear-gradient(135deg, rgba(0, 0, 0, 0.03) 0%, rgba(0, 0, 0, 0.08) 100%)'
  };
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
  };
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.lg};
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  transition: all 0.2s ease;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: ${({ theme }) => theme.shadows.md};
  }
`;

const MatchingTitle = styled.div`
  color: ${({ theme }) => theme.colors.primary};
  font-weight: 700;
  margin-bottom: ${({ theme }) => theme.spacing.sm};
  text-align: center;
  font-size: 0.95rem;
`;

const MatchingPrize = styled.div`
  font-size: 1.3rem;
  font-weight: 700;
  margin-bottom: ${({ theme }) => theme.spacing.xs};
  color: ${({ theme }) => theme.colors.primary};
`;

const MatchingUSDValue = styled.div`
  font-size: 0.85rem;
  color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)'
  };
  margin-bottom: ${({ theme }) => theme.spacing.xs};
  font-weight: 500;
`;

const MatchingWinners = styled.div`
  font-size: 0.8rem;
  color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'
  };
  font-weight: 500;
`;

const TotalPlayers = styled.div`
  padding: ${({ theme }) => theme.spacing.xl};
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'rgba(255, 255, 255, 0.02)'
      : 'rgba(0, 0, 0, 0.02)'
  };
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  @media (max-width: 768px) {
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing.sm};
    text-align: center;
  }
`;

const TotalPlayersLabel = styled.div`
  font-weight: 600;
  font-size: 1.1rem;
  color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)'
  };
`;

const TotalPlayersValue = styled.div`
  font-weight: 700;
  font-size: 1.3rem;
  color: ${({ theme }) => theme.colors.primary};
`;

const ActionButtons = styled.div`
  padding: ${({ theme }) => theme.spacing.xl};
  display: flex;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md};
  flex-wrap: wrap;
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'rgba(255, 255, 255, 0.02)'
      : 'rgba(0, 0, 0, 0.02)'
  };
  border-top: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
  };
  
  @media (max-width: 768px) {
    flex-direction: column;
    align-items: center;
  }
`;

const FilterSection = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  padding: ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.03)'
  };
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'
  };
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.md};
`;

const FilterGroup = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const FilterLabel = styled.label`
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.textSubtle};
  font-weight: 500;
`;

const FilterSelect = styled.select`
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'
  };
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.9)'
  };
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.9rem;
  cursor: pointer;
  
  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${({ theme }) => theme.spacing.lg};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const StatCard = styled(Card)`
  text-align: center;
  padding: ${({ theme }) => theme.spacing.lg};
  background: linear-gradient(135deg, 
    ${({ theme }) => theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'}, 
    ${({ theme }) => theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'}
  );
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
  };
`;

const StatValue = styled.div`
  font-size: 2rem;
  font-weight: bold;
  color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const StatLabel = styled.div`
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.textSubtle};
  font-weight: 500;
`;

const WinnersList = styled.div`
  margin-top: ${({ theme }) => theme.spacing.xl};
`;

// Datos mock eliminados - ahora usando datos reales del blockchain

const Winners: React.FC = () => {
  const { active, account, connectWallet } = useWeb3();
  const [currentRoundIndex, setCurrentRoundIndex] = useState(0);
  const [realRounds, setRealRounds] = useState<WinnerRound[]>([]);
  const [roundsCount, setRoundsCount] = useState<number>(3);
  // CRITICAL FIX: Initialize loading to false to prevent deadlock
  // If initialized to true, the check on line 745 prevents loadWinnersData from executing
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterPeriod, setFilterPeriod] = useState<'all' | 'week' | 'month'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'prize' | 'players'>('date');

  // Refs para prevenir race conditions en el montaje del componente
  const loadedRef = useRef(false);
  const loadingRef = useRef(false);

  // Función para cargar datos reales de ganadores del contrato
  const loadWinnersData = useCallback(async (count: number = 3) => {
    // Evitar cargas múltiples simultáneas usando ref para evitar recrear el callback
    if (loadingRef.current) {
      logger.debug('Load already in progress, skipping');
      return;
    }

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      logger.debug('Loading winners data from contract', { count });

      // Cargar datos reales del blockchain con timeout
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Request timeout')), 30000)
      );

      const winnersData = await Promise.race([
        getWinnersData(count),
        timeoutPromise
      ]) as { rounds: WinnerRound[]; error?: string };

      if (winnersData.error) {
        logger.error('Error in winners data:', winnersData.error);
        setError(winnersData.error);
      } else if (winnersData.rounds && winnersData.rounds.length > 0) {
        logger.info('Winners data loaded successfully', { roundsCount: winnersData.rounds.length });
        setRealRounds(winnersData.rounds);
        setError(null);
      } else {
        logger.debug('No winners data available yet');
        setError('No draws data available yet. The first draw will be conducted after 24 hours of activity.');
      }
    } catch (error: any) {
      logger.error('Error loading winners data:', error?.message || 'Unknown error');
      const errorMessage = error?.message === 'Request timeout'
        ? 'The request took too long. Please try again.'
        : 'Error loading winners data. Please check your connection and try again.';
      setError(errorMessage);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []); // Sin dependencias - usa refs para el estado mutable

  useEffect(() => {
    // Solo cargar una vez al montar el componente usando ref para prevenir race conditions
    if (!loadedRef.current) {
      loadedRef.current = true;
      loadWinnersData(roundsCount);
    }

    // Cleanup: reset ref cuando el componente se desmonte
    return () => {
      loadedRef.current = false;
    };
  }, []); // Eliminamos dependencias para evitar recargas innecesarias

  // Efecto separado para actualizar cuando cambia roundsCount
  useEffect(() => {
    if (loadedRef.current && roundsCount > 3) {
      loadWinnersData(roundsCount);
    }
  }, [roundsCount, loadWinnersData]);

  // SOLO usar datos reales - NO usar mock data
  const currentRounds = realRounds;
  const currentRound = currentRounds[currentRoundIndex];

  const goToPrevRound = () => {
    if (currentRoundIndex < currentRounds.length - 1) {
      setCurrentRoundIndex(currentRoundIndex + 1);
    }
  };

  const goToNextRound = () => {
    if (currentRoundIndex > 0) {
      setCurrentRoundIndex(currentRoundIndex - 1);
    }
  };

  const goToLatest = () => {
    setCurrentRoundIndex(0);
  };

  // Calculate statistics from rounds data
  const calculateStats = useCallback(() => {
    if (!realRounds.length) return null;

    const totalPrizePool = realRounds.reduce((sum, round) => {
      const prizeValue = parseFloat(round.prizePool.tokenAmount.replace(/[^\d.]/g, '')) || 0;
      return sum + prizeValue;
    }, 0);

    const totalPlayers = realRounds.reduce((sum, round) => sum + round.totalPlayers, 0);
    const totalWinners = realRounds.reduce((sum, round) => {
      return sum + round.matches.reduce((matchSum, match) => matchSum + match.winners, 0);
    }, 0);

    const avgPrizePool = totalPrizePool / realRounds.length;

    return {
      totalRounds: realRounds.length,
      totalPrizePool: totalPrizePool.toFixed(2),
      avgPrizePool: avgPrizePool.toFixed(2),
      totalPlayers,
      totalWinners
    };
  }, [realRounds]);

  // Filter rounds based on period
  const filteredRounds = useMemo(() => {
    if (filterPeriod === 'all') return realRounds;

    const now = new Date();
    const filterDate = new Date();

    if (filterPeriod === 'week') {
      filterDate.setDate(now.getDate() - 7);
    } else if (filterPeriod === 'month') {
      filterDate.setMonth(now.getMonth() - 1);
    }

    return realRounds.filter(round => {
      const roundDate = new Date(round.date);
      return roundDate >= filterDate;
    });
  }, [realRounds, filterPeriod]);

  // Sort rounds
  const sortedRounds = useMemo(() => {
    const rounds = [...filteredRounds];

    switch (sortBy) {
      case 'prize':
        return rounds.sort((a, b) => {
          const prizeA = parseFloat(a.prizePool.tokenAmount.replace(/[^\d.]/g, '')) || 0;
          const prizeB = parseFloat(b.prizePool.tokenAmount.replace(/[^\d.]/g, '')) || 0;
          return prizeB - prizeA;
        });
      case 'players':
        return rounds.sort((a, b) => b.totalPlayers - a.totalPlayers);
      case 'date':
      default:
        return rounds.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
  }, [filteredRounds, sortBy]);

  const stats = calculateStats();

  if (loading && realRounds.length === 0) {
    return (
      <WinnersContainer>
        <PageTitle>🏆 Winners History</PageTitle>
        <Card style={{ padding: '3rem', textAlign: 'center' }}>
          <LotterySpinner
            size="large"
            message="Loading winners history from the blockchain..."
          />
          <p style={{ marginTop: '1rem', opacity: 0.7, fontSize: '0.9rem' }}>
            This may take a few seconds...
          </p>
        </Card>
      </WinnersContainer>
    );
  }

  if (error && realRounds.length === 0) {
    return (
      <WinnersContainer>
        <PageTitle>🏆 Winners History</PageTitle>
        <Card style={{ padding: '3rem', textAlign: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>⚠️</div>
          <h3 style={{ marginBottom: '1rem' }}>{error || 'No data available'}</h3>
          <p style={{ marginTop: '1rem', opacity: 0.7, maxWidth: '500px', margin: '0 auto' }}>
            {error.includes('draws')
              ? 'No draws have been conducted on the platform yet.'
              : 'There was a problem loading the data. Please try again.'}
          </p>
          <Button
            variant="primary"
            onClick={() => loadWinnersData(roundsCount)}
            style={{ marginTop: '2rem' }}
          >
            🔄 Try again
          </Button>
        </Card>
      </WinnersContainer>
    );
  }

  if (!currentRound && realRounds.length === 0) {
    return (
      <WinnersContainer>
        <PageTitle>🏆 Winners History</PageTitle>
        <Card style={{ padding: '3rem', textAlign: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎰</div>
          <h3>No draws available yet</h3>
          <p style={{ marginTop: '1rem', opacity: 0.7 }}>
            The first draw will be conducted soon. Come back later!
          </p>
        </Card>
      </WinnersContainer>
    );
  }

  return (
    <WinnersContainer>
      <PageTitle>🏆 Winners History</PageTitle>


      {/* Filter Section */}
      <FilterSection>
        <FilterGroup>
          <FilterLabel>Period:</FilterLabel>
          <FilterSelect
            value={filterPeriod}
            onChange={(e) => setFilterPeriod(e.target.value as 'all' | 'week' | 'month')}
          >
            <option value="all">All time</option>
            <option value="week">Last week</option>
            <option value="month">Last month</option>
          </FilterSelect>
        </FilterGroup>

        <FilterGroup>
          <FilterLabel>Sort by:</FilterLabel>
          <FilterSelect
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'prize' | 'players')}
          >
            <option value="date">Most recent</option>
            <option value="prize">Highest prize</option>
            <option value="players">Most participants</option>
          </FilterSelect>
        </FilterGroup>

        <div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const next = roundsCount + 10;
              setRoundsCount(next);
              loadWinnersData(next);
            }}
          >
            📊 Load more draws
          </Button>
        </div>
      </FilterSection>

      <MainRoundCard>
        {currentRound.isLatest && <LatestTag />}

        <RoundHeader>
          <RoundTitleSection>
            <RoundTitle>
              Round <RoundNumber>{currentRound.drawId}</RoundNumber>
            </RoundTitle>
            <RoundDate>Draw: {currentRound.date}</RoundDate>
          </RoundTitleSection>
          <Navigation>
            <NavButton
              onClick={goToPrevRound}
              disabled={currentRoundIndex === currentRounds.length - 1}
              aria-label="Previous draw"
              title="Previous draw"
            >
              ‹
            </NavButton>
            <NavButton
              onClick={goToNextRound}
              disabled={currentRoundIndex === 0}
              aria-label="Next draw"
              title="Next draw"
            >
              ›
            </NavButton>
            <NavButton
              onClick={goToLatest}
              disabled={currentRoundIndex === 0}
              aria-label="Latest draw"
              title="Latest draw"
            >
              »
            </NavButton>
          </Navigation>
        </RoundHeader>

        <WinningNumbersSection>
          <WinningNumbersTitle>Winning number</WinningNumbersTitle>
          <NumbersContainer>
            {currentRound.winningNumbers.map((number, index) => (
              <NumberBall key={index} number={number} size="large">
                {number}
              </NumberBall>
            ))}
          </NumbersContainer>
          <div style={{
            textAlign: 'center',
            marginTop: '20px',
            opacity: 0.7,
            fontSize: '0.9rem',
            fontWeight: 500
          }}>
            Verified draw with Chainlink VRF
          </div>
        </WinningNumbersSection>

        <PrizePoolSection>
          <PrizePoolInfo>
            <PrizePoolTitle>Prize pool</PrizePoolTitle>
            <PrizeAmount>~{currentRound.prizePool.usdValue}</PrizeAmount>
            <TokenAmount>{currentRound.prizePool.tokenAmount}</TokenAmount>
          </PrizePoolInfo>

          <div>
            <MatchingRules>
              Match the winning number in the same order to share the prizes.
            </MatchingRules>
            <MatchingTable>
              {currentRound.matches.map((match, index) => (
                <MatchingItem key={index}>
                  <MatchingTitle>{match.type}</MatchingTitle>
                  <MatchingPrize>{match.prize}</MatchingPrize>
                  <MatchingUSDValue>~{match.usdValue}</MatchingUSDValue>
                  <MatchingUSDValue>{match.prizePerTicket} USDT each</MatchingUSDValue>
                  <MatchingWinners>{match.winners} winning tickets</MatchingWinners>
                </MatchingItem>
              ))}
            </MatchingTable>
          </div>
        </PrizePoolSection>

        <TotalPlayers>
          <TotalPlayersLabel>
            Total players for this draw:
          </TotalPlayersLabel>
          <TotalPlayersValue>{currentRound.totalPlayers}</TotalPlayersValue>
        </TotalPlayers>

        <ActionButtons>
          <Button
            variant="outline"
            onClick={() => window.open(`https://bscscan.com/address/${process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS}`, '_blank')}
          >
            View Contract on BSCScan
          </Button>
          {currentRound.blockNumber && (
            <Button
              variant="outline"
              onClick={() => window.open(`https://bscscan.com/block/${currentRound.blockNumber}`, '_blank')}
            >
              View Block on BSCScan #{currentRound.blockNumber}
            </Button>
          )}
        </ActionButtons>
      </MainRoundCard>


      {/* CTA conectar billetera para ver más detalle de cuenta si aplica */}
      {!active || !account ? (
        <ConnectWalletCTA
          title="Connect your wallet to personalize your experience"
          description="By connecting your wallet you can view your tickets and personal statistics."
          onConnect={connectWallet}
        />
      ) : null}
    </WinnersContainer>
  );
};

export default Winners;