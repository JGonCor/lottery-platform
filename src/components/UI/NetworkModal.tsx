/**
 * Network Modal Component
 * Modal for switching to correct network
 */

import React, { useState } from 'react';
import styled from 'styled-components';
import Button from './Button';

export interface NetworkModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentNetwork: string;
  targetNetwork: string;
  onSwitchNetwork: () => Promise<void>;
}

const Overlay = styled.div<{ $isOpen: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  opacity: ${({ $isOpen }) => ($isOpen ? 1 : 0)};
  pointer-events: ${({ $isOpen }) => ($isOpen ? 'all' : 'none')};
  transition: opacity 0.3s ease;
  padding: ${({ theme }) => theme.spacing.md};
`;

const Modal = styled.div`
  background: ${({ theme }) =>
    theme.mode === 'dark'
      ? 'linear-gradient(135deg, rgba(30, 30, 30, 0.95), rgba(20, 20, 20, 0.98))'
      : 'linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(245, 245, 245, 0.95))'};
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  padding: ${({ theme }) => theme.spacing.xl};
  max-width: 500px;
  width: 100%;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  border: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'};
  position: relative;
`;

const CloseButton = styled.button`
  position: absolute;
  top: ${({ theme }) => theme.spacing.md};
  right: ${({ theme }) => theme.spacing.md};
  background: none;
  border: none;
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.5rem;
  cursor: pointer;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
  
  &:hover {
    background: ${({ theme }) =>
      theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const Icon = styled.div`
  font-size: 3rem;
  text-align: center;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const Title = styled.h2`
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.5rem;
  font-weight: 700;
  text-align: center;
  margin: 0 0 ${({ theme }) => theme.spacing.md} 0;
`;

const Description = styled.p`
  color: ${({ theme }) => theme.colors.text};
  font-size: 1rem;
  line-height: 1.6;
  text-align: center;
  margin: 0 0 ${({ theme }) => theme.spacing.lg} 0;
`;

const NetworkInfo = styled.div`
  background: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)'};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
`;

const NetworkRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => `${theme.spacing.sm} 0`};
  
  &:not(:last-child) {
    border-bottom: 1px solid ${({ theme }) =>
      theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'};
  }
`;

const NetworkLabel = styled.span`
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.9rem;
`;

const NetworkValue = styled.span<{ $isError?: boolean }>`
  color: ${({ $isError, theme }) =>
    $isError ? '#ef4444' : theme.colors.text};
  font-weight: 600;
  font-size: 0.95rem;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.md};
  
  @media (max-width: 480px) {
    flex-direction: column;
  }
`;

const NetworkModal: React.FC<NetworkModalProps> = ({
  isOpen,
  onClose,
  currentNetwork,
  targetNetwork,
  onSwitchNetwork,
}) => {
  const [isSwitching, setIsSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSwitchClick = async () => {
    setIsSwitching(true);
    setError(null);
    
    try {
      await onSwitchNetwork();
      // If successful, modal will close from parent
    } catch (error: any) {
      console.error('Failed to switch network', error);
      
      // Set user-friendly error message
      let errorMessage = 'Failed to switch network. Please try again.';
      if (error.code === 4001) {
        errorMessage = 'Network switch was rejected. Please accept the request in your wallet.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <Overlay $isOpen={isOpen} onClick={onClose}>
      <Modal onClick={(e) => e.stopPropagation()}>
        <CloseButton onClick={onClose} aria-label="Close" disabled={isSwitching}>
          ×
        </CloseButton>
        
        <Icon>⚠️</Icon>
        
        <Title>Wrong Network</Title>
        
        <Description>
          Please switch to {targetNetwork} to use Nexus Lottery
        </Description>
        
        <NetworkInfo>
          <NetworkRow>
            <NetworkLabel>Current Network:</NetworkLabel>
            <NetworkValue $isError>{currentNetwork}</NetworkValue>
          </NetworkRow>
          <NetworkRow>
            <NetworkLabel>Required Network:</NetworkLabel>
            <NetworkValue>{targetNetwork}</NetworkValue>
          </NetworkRow>
        </NetworkInfo>
        
        {error && (
          <Description style={{ color: '#ef4444', marginTop: '1rem', marginBottom: '0.5rem' }}>
            {error}
          </Description>
        )}
        
        <ButtonGroup>
          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={handleSwitchClick}
            loading={isSwitching}
            disabled={isSwitching}
          >
            {isSwitching ? 'Switching...' : `Switch to ${targetNetwork}`}
          </Button>
          
          <Button
            variant="ghost"
            size="md"
            fullWidth
            onClick={onClose}
            disabled={isSwitching}
          >
            Cancel
          </Button>
        </ButtonGroup>
      </Modal>
    </Overlay>
  );
};

export default NetworkModal;

