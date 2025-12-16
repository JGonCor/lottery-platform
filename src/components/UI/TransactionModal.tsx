import React from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import Button from './Button';

type TransactionStep = 'approve' | 'confirm' | 'pending' | 'success' | 'error';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStep: TransactionStep;
  txHash?: string;
  error?: string;
  title?: string;
}

const Overlay = styled(motion.div)`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: ${({ theme }) => theme.spacing.md};
`;

const Modal = styled(motion.div)`
  background: ${({ theme }) => theme.colors.cardBackground};
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  padding: ${({ theme }) => theme.spacing.xl};
  max-width: 480px;
  width: 100%;
  box-shadow: ${({ theme }) => theme.shadows.xl};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  position: relative;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 16px;
  right: 16px;
  background: none;
  border: none;
  color: ${({ theme }) => theme.colors.text};
  font-size: 24px;
  cursor: pointer;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
  
  &:hover {
    background: ${({ theme }) => theme.colors.backgroundDisabled};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const Title = styled.h2`
  color: ${({ theme }) => theme.colors.text};
  font-size: 20px;
  font-weight: 700;
  text-align: center;
  margin: 0 0 24px 0;
`;

const StepsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
`;

const StepItem = styled(motion.div)<{ $status: 'pending' | 'active' | 'completed' | 'error' }>`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-radius: 12px;
  background: ${({ theme, $status }) =>
    $status === 'active'
      ? theme.colors.primary + '15'
      : theme.colors.backgroundAlt};
  border: 1px solid
    ${({ theme, $status }) =>
      $status === 'completed'
        ? theme.colors.success
        : $status === 'error'
        ? theme.colors.failure
        : $status === 'active'
        ? theme.colors.primary
        : theme.colors.cardBorder};
  transition: all 0.3s ease;
`;

const StepIcon = styled(motion.div)<{ $status: 'pending' | 'active' | 'completed' | 'error' }>`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: ${({ theme, $status }) =>
    $status === 'completed'
      ? theme.colors.success
      : $status === 'error'
      ? theme.colors.failure
      : $status === 'active'
      ? theme.colors.gradientPrimary
      : theme.colors.backgroundDisabled};
  color: ${({ $status, theme }) => 
    $status === 'pending' ? theme.colors.textDisabled : 'white'};
  box-shadow: ${({ $status, theme }) =>
    $status === 'active' || $status === 'completed' ? theme.shadows.md : 'none'};
  transition: all 0.3s ease;
  
  ${({ $status }) =>
    $status === 'active' &&
    `
      animation: pulse 2s infinite;
      
      @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.05); }
      }
    `}
`;

const StepContent = styled.div`
  flex: 1;
`;

const StepTitle = styled.div`
  font-weight: 600;
  font-size: 14px;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 4px;
`;

const StepDescription = styled.div`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.textSubtle};
`;

const LinkButton = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  margin-top: 16px;
  transition: opacity 0.2s;
  
  &:hover {
    opacity: 0.8;
    text-decoration: underline;
  }
`;

const SuccessContainer = styled.div`
  text-align: center;
  padding: 24px 0;
`;

const SuccessIcon = styled(motion.div)`
  font-size: 64px;
  margin-bottom: 16px;
`;

const SuccessText = styled.p`
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 24px;
  font-size: 16px;
`;

const ErrorContainer = styled.div`
  text-align: center;
  padding: 24px 0;
`;

const ErrorIcon = styled(motion.div)`
  font-size: 64px;
  margin-bottom: 16px;
`;

const ErrorText = styled.p`
  color: ${({ theme }) => theme.colors.failure};
  margin-bottom: 8px;
  font-size: 16px;
  font-weight: 600;
`;

const ErrorMessage = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.colors.textSubtle};
  margin-bottom: 24px;
`;

const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  currentStep,
  txHash,
  error,
  title = 'Processing Transaction',
}) => {
  const steps = [
    {
      id: 'approve',
      icon: '🔐',
      title: 'Approve USDT',
      description: 'Authorize the spending of USDT',
    },
    {
      id: 'confirm',
      icon: '✍️',
      title: 'Confirm Purchase',
      description: 'Sign the transaction in your wallet',
    },
    {
      id: 'pending',
      icon: '⏳',
      title: 'Processing',
      description: 'Waiting for blockchain confirmation',
    },
  ];

  const getStepStatus = (stepId: string) => {
    const stepOrder = ['approve', 'confirm', 'pending', 'success'];
    const currentIndex = stepOrder.indexOf(currentStep);
    const stepIndex = stepOrder.indexOf(stepId);

    if (currentStep === 'error') return 'error';
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'active';
    return 'pending';
  };

  const networkType = process.env.REACT_APP_NETWORK === 'testnet' ? 'testnet.' : '';
  const scanUrl = txHash ? `https://${networkType}bscscan.com/tx/${txHash}` : '';

  return (
    <AnimatePresence>
      {isOpen && (
        <Overlay
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={currentStep !== 'pending' ? onClose : undefined}
        >
          <Modal
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            {currentStep !== 'pending' && <CloseButton onClick={onClose}>×</CloseButton>}
            
            <Title>
              {currentStep === 'success'
                ? 'Purchase Successful! 🎉'
                : currentStep === 'error'
                ? 'Error in the Transaction'
                : title}
            </Title>

            {currentStep !== 'success' && currentStep !== 'error' && (
              <StepsContainer>
                {steps.map((step, index) => {
                  const status = getStepStatus(step.id);
                  return (
                    <StepItem
                      key={step.id}
                      $status={status}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <StepIcon $status={status}>
                        {status === 'completed' ? '✓' : step.icon}
                      </StepIcon>
                      <StepContent>
                        <StepTitle>{step.title}</StepTitle>
                        <StepDescription>{step.description}</StepDescription>
                      </StepContent>
                    </StepItem>
                  );
                })}
              </StepsContainer>
            )}

            {currentStep === 'success' && (
              <SuccessContainer>
                <SuccessIcon
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', damping: 15, stiffness: 200 }}
                >
                  🎉
                </SuccessIcon>
                <SuccessText>
                  Your ticket has been purchased successfully!
                </SuccessText>
                {scanUrl && (
                  <LinkButton
                    href={scanUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View Transaction on BscScan →
                  </LinkButton>
                )}
                <Button
                  variant="primary"
                  fullWidth
                  onClick={onClose}
                  style={{ marginTop: '16px' }}
                >
                  Close
                </Button>
              </SuccessContainer>
            )}

            {currentStep === 'error' && (
              <ErrorContainer>
                <ErrorIcon
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', damping: 15, stiffness: 200 }}
                >
                  ❌
                </ErrorIcon>
                <ErrorText>Error in the transaction</ErrorText>
                <ErrorMessage>
                  {error || 'There was a problem processing your transaction. Please try again.'}
                </ErrorMessage>
                <Button variant="primary" fullWidth onClick={onClose}>
                  Close
                </Button>
              </ErrorContainer>
            )}
          </Modal>
        </Overlay>
      )}
    </AnimatePresence>
  );
};

export default TransactionModal;

