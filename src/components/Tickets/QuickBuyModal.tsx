/**
 * Quick Buy Modal - PancakeSwap-style ticket purchase modal
 * Features:
 * - Quick ticket quantity selection
 * - Auto-generate random numbers
 * - Edit individual ticket numbers
 * - Duplicate detection
 * - One-click purchase
 */

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';
import Button from '../UI/Button';

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 9999;
  padding: 0;
  animation: fadeIn 0.2s ease-out;
  
  @media (min-width: 480px) {
    align-items: center;
    padding: 16px;
  }
  
  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
`;

const ModalContainer = styled.div`
  background: ${({ theme }) => 
    theme.mode === 'dark' 
      ? '#1a1d2e'  /* Solid dark background */
      : '#ffffff'  /* Solid white background */
  };
  border-radius: 20px;
  width: 100%;
  max-width: 100%;
  max-height: 95vh;
  display: flex;
  flex-direction: column;
  box-shadow: 
    0 0 0 1px ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'},
    0 25px 50px -12px rgba(0, 0, 0, 0.5),
    0 0 100px rgba(59, 130, 246, 0.15);
  animation: slideUp 0.3s ease-out;
  
  @media (min-width: 480px) {
    max-width: 420px;
    border-radius: 24px;
    max-height: 90vh;
  }
  
  @keyframes slideUp {
    from {
      opacity: 0;
      transform: translateY(20px) scale(0.98);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'};
  background: ${({ theme }) => 
    theme.mode === 'dark' 
      ? 'rgba(255,255,255,0.02)' 
      : 'rgba(0,0,0,0.02)'};
`;

const ModalTitle = styled.h3`
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: ${({ theme }) => theme.mode === 'dark' ? '#ffffff' : '#1a1d2e'};
`;

const CloseButton = styled.button`
  background: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'};
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: 1.25rem;
  cursor: pointer;
  color: ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)'};
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  
  &:hover {
    background: ${({ theme }) => 
      theme.mode === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'};
    color: ${({ theme }) => theme.mode === 'dark' ? '#ffffff' : '#000000'};
  }
`;

const ModalBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0;
`;

const TopSection = styled.div`
  padding: 20px 24px;
  border-bottom: 1px solid ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'};
`;

const CostRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
`;

const CostLabel = styled.span`
  color: ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)'};
  font-size: 0.9rem;
`;

const CostValue = styled.span`
  font-weight: 700;
  font-size: 1.1rem;
  color: ${({ theme }) => theme.mode === 'dark' ? '#ffffff' : '#1a1d2e'};
`;

const QuantitySelector = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
`;

const QuantityButton = styled.button<{ $active: boolean }>`
  flex: 1;
  min-width: 45px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 2px solid ${({ $active, theme }) => 
    $active 
      ? theme.colors.primary 
      : theme.mode === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'};
  background: ${({ $active, theme }) => 
    $active 
      ? `${theme.colors.primary}20` 
      : theme.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'};
  color: ${({ $active, theme }) => 
    $active 
      ? theme.colors.primary 
      : theme.mode === 'dark' ? '#ffffff' : '#1a1d2e'};
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
  
  @media (min-width: 480px) {
    min-width: 55px;
    padding: 12px 16px;
    border-radius: 12px;
    font-size: 0.9rem;
  }
  
  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    background: ${({ theme }) => `${theme.colors.primary}15`};
    transform: translateY(-1px);
  }
  
  &:active {
    transform: scale(0.98);
  }
`;

const InfoText = styled.p`
  font-size: 0.8rem;
  color: ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)'};
  margin: 16px 0 0 0;
  line-height: 1.5;
`;

const ActionRow = styled.div`
  padding: 16px 24px;
  border-bottom: 1px solid ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'};
`;

const TicketsScroll = styled.div`
  max-height: 300px;
  overflow-y: auto;
  padding: 16px 24px;
  background: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.02)'};
  
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  
  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => 
      theme.mode === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)'};
    border-radius: 3px;
  }
`;

const TicketRow = styled.div<{ $isDuplicate: boolean }>`
  margin-bottom: 12px;
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const TicketHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
`;

const TicketLabel = styled.span`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)'};
  font-weight: 600;
`;

const DuplicateWarning = styled.span`
  font-size: 0.7rem;
  color: #f59e0b;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 4px;
`;

const DigitsContainer = styled.div<{ $focused: boolean; $isDuplicate: boolean }>`
  display: flex;
  gap: 4px;
  padding: 8px 10px;
  background: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'};
  border-radius: 16px;
  border: 2px solid ${({ $focused, $isDuplicate, theme }) => 
    $isDuplicate 
      ? '#f59e0b' 
      : $focused 
        ? theme.colors.primary 
        : theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'};
  transition: all 0.2s;
  justify-content: center;
  
  @media (min-width: 480px) {
    gap: 6px;
    padding: 10px 14px;
  }
  
  &:hover {
    border-color: ${({ $isDuplicate, theme }) => 
      $isDuplicate ? '#f59e0b' : theme.colors.primary}50;
  }
`;

const DigitInput = styled.input`
  width: 36px;
  height: 36px;
  border: none;
  background: linear-gradient(135deg, ${({ theme }) => theme.colors.primary}, ${({ theme }) => theme.colors.primary}dd);
  color: white;
  font-size: 0.9rem;
  font-weight: 700;
  text-align: center;
  border-radius: 50%;
  outline: none;
  transition: all 0.2s;
  box-shadow: 0 2px 8px ${({ theme }) => theme.colors.primary}40;
  
  /* Touch-friendly size on mobile */
  @media (min-width: 480px) {
    width: 42px;
    height: 42px;
    font-size: 1rem;
  }
  
  &:focus {
    transform: scale(1.1);
    box-shadow: 0 0 0 3px ${({ theme }) => `${theme.colors.primary}40`}, 0 4px 12px ${({ theme }) => theme.colors.primary}50;
  }
  
  &::placeholder {
    color: rgba(255, 255, 255, 0.5);
  }
  
  /* Hide number spinners */
  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  -moz-appearance: textfield;
`;

const ModalFooter = styled.div`
  padding: 20px 24px;
  border-top: 1px solid ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'};
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'};
  border-radius: 0 0 24px 24px;
`;

const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)'};
`;

const TotalRow = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 1.2rem;
  font-weight: 700;
  color: ${({ theme }) => theme.mode === 'dark' ? '#ffffff' : '#1a1d2e'};
  padding-top: 12px;
  border-top: 1px solid ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'};
`;

const DiscountBadge = styled.span`
  color: #10b981;
  font-weight: 600;
`;

interface Ticket {
  id: number;
  numbers: number[];
}

interface QuickBuyModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketPrice: number;
  maxTickets: number;
  discountPercent: number;
  usdtBalance: number;
  onBuy: (tickets: number[][]) => Promise<void>;
  calculateDiscount: (count: number) => Promise<number>;
}

const QUANTITY_OPTIONS = [1, 5, 10, 20, 50, 100];

const generateRandomTicket = (): number[] => 
  Array.from({ length: 6 }, () => Math.floor(Math.random() * 10));

const QuickBuyModal: React.FC<QuickBuyModalProps> = ({
  isOpen,
  onClose,
  ticketPrice,
  maxTickets,
  usdtBalance,
  onBuy,
  calculateDiscount,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [focusedTicket, setFocusedTicket] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [discount, setDiscount] = useState(0);
  const inputRefs = useRef<(HTMLInputElement | null)[][]>([]);

  // Generate tickets when quantity changes
  useEffect(() => {
    if (isOpen) {
      const newTickets = Array.from({ length: quantity }, (_, i) => ({
        id: i + 1,
        numbers: generateRandomTicket(),
      }));
      setTickets(newTickets);
    }
  }, [quantity, isOpen]);

  // Calculate discount when quantity changes
  useEffect(() => {
    let cancelled = false;
    const fetchDiscount = async () => {
      try {
        const d = await calculateDiscount(quantity);
        if (!cancelled) setDiscount(d || 0);
      } catch {
        if (!cancelled) setDiscount(0);
      }
    };
    fetchDiscount();
    return () => { cancelled = true; };
  }, [quantity, calculateDiscount]);

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setQuantity(1);
      setFocusedTicket(null);
      setIsProcessing(false);
    }
  }, [isOpen]);

  // Find duplicate tickets
  const duplicates = useMemo(() => {
    const seen = new Map<string, number[]>();
    tickets.forEach((ticket, idx) => {
      const key = ticket.numbers.join('');
      if (seen.has(key)) {
        seen.get(key)!.push(idx);
      } else {
        seen.set(key, [idx]);
      }
    });
    const dupeIndices = new Set<number>();
    seen.forEach((indices) => {
      if (indices.length > 1) {
        indices.forEach((i) => dupeIndices.add(i));
      }
    });
    return dupeIndices;
  }, [tickets]);

  const subtotal = quantity * ticketPrice;
  const discountAmount = (subtotal * discount) / 100;
  const total = Math.max(0, subtotal - discountAmount);
  const canAfford = usdtBalance >= total;

  const handleRandomizeAll = () => {
    setTickets((prev) =>
      prev.map((t) => ({ ...t, numbers: generateRandomTicket() }))
    );
  };

  const handleDigitChange = useCallback((ticketIndex: number, digitIndex: number, value: string) => {
    const num = parseInt(value.slice(-1), 10);
    if (isNaN(num)) return;
    
    setTickets((prev) =>
      prev.map((t, i) => {
        if (i !== ticketIndex) return t;
        const newNumbers = [...t.numbers];
        newNumbers[digitIndex] = num;
        return { ...t, numbers: newNumbers };
      })
    );
    
    // Auto-focus next input
    if (digitIndex < 5) {
      const nextInput = inputRefs.current[ticketIndex]?.[digitIndex + 1];
      if (nextInput) nextInput.focus();
    }
  }, []);

  const handleKeyDown = useCallback((
    e: React.KeyboardEvent<HTMLInputElement>,
    ticketIndex: number,
    digitIndex: number
  ) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      setTickets((prev) =>
        prev.map((t, i) => {
          if (i !== ticketIndex) return t;
          const newNumbers = [...t.numbers];
          newNumbers[digitIndex] = Math.floor(Math.random() * 10); // Replace with random
          return { ...t, numbers: newNumbers };
        })
      );
      // Focus previous input
      if (digitIndex > 0) {
        const prevInput = inputRefs.current[ticketIndex]?.[digitIndex - 1];
        if (prevInput) prevInput.focus();
      }
    } else if (e.key === 'ArrowLeft' && digitIndex > 0) {
      const prevInput = inputRefs.current[ticketIndex]?.[digitIndex - 1];
      if (prevInput) prevInput.focus();
    } else if (e.key === 'ArrowRight' && digitIndex < 5) {
      const nextInput = inputRefs.current[ticketIndex]?.[digitIndex + 1];
      if (nextInput) nextInput.focus();
    }
  }, []);

  const handleBuy = async () => {
    if (!canAfford || isProcessing) return;
    
    setIsProcessing(true);
    try {
      const ticketNumbers = tickets.map((t) => t.numbers);
      await onBuy(ticketNumbers);
      onClose();
    } catch (error) {
      console.error('Purchase failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <Overlay onClick={(e) => e.target === e.currentTarget && onClose()}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>🎫 Quick Buy Tickets</ModalTitle>
          <CloseButton onClick={onClose}>&times;</CloseButton>
        </ModalHeader>
        
        <ModalBody>
          <TopSection>
            <CostRow>
              <CostLabel>Price per ticket:</CostLabel>
              <CostValue>{ticketPrice.toFixed(2)} USDT</CostValue>
            </CostRow>
            
            <QuantitySelector>
              {QUANTITY_OPTIONS.filter(q => q <= maxTickets).map((q) => (
                <QuantityButton
                  key={q}
                  $active={quantity === q}
                  onClick={() => setQuantity(q)}
                >
                  {q}
                </QuantityButton>
              ))}
            </QuantitySelector>
            
            <InfoText>
              💡 Numbers are randomized. Tap any number to edit. 
              First digits match from left to right for prizes.
            </InfoText>
          </TopSection>
          
          <ActionRow>
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              onClick={handleRandomizeAll}
              disabled={isProcessing}
            >
              🎲 Randomize All
            </Button>
          </ActionRow>
          
          <TicketsScroll>
            {tickets.map((ticket, ticketIdx) => {
              const isDuplicate = duplicates.has(ticketIdx);
              
              // Initialize refs array
              if (!inputRefs.current[ticketIdx]) {
                inputRefs.current[ticketIdx] = [];
              }
              
              return (
                <TicketRow key={ticket.id} $isDuplicate={isDuplicate}>
                  <TicketHeader>
                    <TicketLabel>#{String(ticket.id).padStart(3, '0')}</TicketLabel>
                    {isDuplicate && <DuplicateWarning>⚠️ Duplicate</DuplicateWarning>}
                  </TicketHeader>
                  <DigitsContainer
                    $focused={focusedTicket === ticketIdx}
                    $isDuplicate={isDuplicate}
                  >
                    {ticket.numbers.map((digit, digitIdx) => (
                      <DigitInput
                        key={digitIdx}
                        ref={(el) => {
                          if (inputRefs.current[ticketIdx]) {
                            inputRefs.current[ticketIdx][digitIdx] = el;
                          }
                        }}
                        type="number"
                        min={0}
                        max={9}
                        value={digit}
                        onChange={(e) => handleDigitChange(ticketIdx, digitIdx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, ticketIdx, digitIdx)}
                        onFocus={() => setFocusedTicket(ticketIdx)}
                        onBlur={() => setFocusedTicket(null)}
                        disabled={isProcessing}
                      />
                    ))}
                  </DigitsContainer>
                </TicketRow>
              );
            })}
          </TicketsScroll>
        </ModalBody>
        
        <ModalFooter>
          <SummaryRow>
            <span>{quantity} ticket{quantity > 1 ? 's' : ''}</span>
            <span>{subtotal.toFixed(2)} USDT</span>
          </SummaryRow>
          {discount > 0 && (
            <SummaryRow>
              <DiscountBadge>Discount ({discount.toFixed(1)}%)</DiscountBadge>
              <DiscountBadge>-{discountAmount.toFixed(2)} USDT</DiscountBadge>
            </SummaryRow>
          )}
          <TotalRow>
            <span>Total</span>
            <span>{total.toFixed(2)} USDT</span>
          </TotalRow>
          
          {!canAfford && (
            <SummaryRow style={{ color: '#ef4444' }}>
              <span>⚠️ Insufficient balance</span>
              <span>You have {usdtBalance.toFixed(2)} USDT</span>
            </SummaryRow>
          )}
          
          {duplicates.size > 0 && (
            <SummaryRow style={{ color: '#f59e0b' }}>
              <span>⚠️ {duplicates.size} duplicate ticket{duplicates.size > 1 ? 's' : ''}</span>
            </SummaryRow>
          )}
          
          <Button
            variant="primary"
            fullWidth
            size="lg"
            onClick={handleBuy}
            loading={isProcessing}
            disabled={!canAfford || isProcessing}
          >
            {isProcessing 
              ? 'Processing...' 
              : `🎟️ Buy ${quantity} Ticket${quantity > 1 ? 's' : ''} for ${total.toFixed(2)} USDT`
            }
          </Button>
        </ModalFooter>
      </ModalContainer>
    </Overlay>
  );

  // Use Portal to render modal at document.body level (outside any parent containers)
  return createPortal(modalContent, document.body);
};

export default QuickBuyModal;

