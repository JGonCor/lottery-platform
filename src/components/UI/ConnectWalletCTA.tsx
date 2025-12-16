/**
 * Connect Wallet CTA Component
 * Call-to-action for wallet connection
 */

import React from 'react';
import styled from 'styled-components';
import Card from './Card';
import Button from './Button';

export interface ConnectWalletCTAProps {
  title?: string;
  description?: string;
  onConnect: () => void;
  loading?: boolean;
}

const CTACard = styled(Card)`
  text-align: center;
  max-width: 500px;
  margin: 0 auto;
`;

const Icon = styled.div`
  font-size: 3rem;
  margin-bottom: ${({ theme }) => theme.spacing.md};
  animation: float 3s ease-in-out infinite;
  
  @keyframes float {
    0%, 100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-10px);
    }
  }
`;

const Title = styled.h2`
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0 0 ${({ theme }) => theme.spacing.md} 0;
  
  @media (min-width: 768px) {
    font-size: 1.75rem;
  }
`;

const Description = styled.p`
  color: ${({ theme }) => theme.colors.text};
  font-size: 1rem;
  line-height: 1.6;
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
`;

const Features = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
  text-align: left;
`;

const Feature = styled.li`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.95rem;
  margin-bottom: ${({ theme }) => theme.spacing.sm};
  
  &:before {
    content: '✓';
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: ${({ theme }) => theme.colors.primary};
    color: white;
    font-weight: bold;
    font-size: 0.75rem;
    flex-shrink: 0;
  }
`;

const ConnectWalletCTA: React.FC<ConnectWalletCTAProps> = ({
  title = 'Conecta tu Billetera',
  description = 'Conecta tu billetera MetaMask para empezar a jugar y ganar grandes premios',
  onConnect,
  loading = false,
}) => {
  return (
    <CTACard variant="elevated" padding="lg">
      <Icon>🦊</Icon>
      
      <Title>{title}</Title>
      
      <Description>{description}</Description>
      
      <Features>
        <Feature>Compra tickets con USDT</Feature>
        <Feature>Participa en sorteos diarios</Feature>
        <Feature>Gana premios en 6 niveles diferentes</Feature>
        <Feature>Reclama tus premios al instante</Feature>
      </Features>
      
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={onConnect}
        loading={loading}
      >
        {loading ? 'Conectando...' : 'Conectar MetaMask'}
      </Button>
      
      <Description style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
        ¿No tienes MetaMask?{' '}
        <a
          href="https://metamask.io/download/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#0FF000', fontWeight: 600, textDecoration: 'underline' }}
        >
          Descárgalo aquí
        </a>
      </Description>
    </CTACard>
  );
};

export default ConnectWalletCTA;

