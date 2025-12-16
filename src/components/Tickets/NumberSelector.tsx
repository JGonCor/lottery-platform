import React, { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import Button from '../UI/Button';

const NumberSelectorContainer = styled.div`
  margin: ${({ theme }) => theme.spacing.lg} 0;
`;

const SelectorTitle = styled.h3`
  color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const SelectorDescription = styled.p`
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  font-size: 0.9rem;
`;

const DigitGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: ${({ theme }) => theme.spacing.xs};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const NumberButton = styled(motion.button)<{ isSelected: boolean }>`
  width: 100%;
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: ${({ isSelected }) => isSelected ? '700' : '500'};
  background: ${({ isSelected, theme }) => 
    isSelected ? 
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 
      theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
  color: ${({ isSelected, theme }) => 
    isSelected ? 'white' : theme.colors.text
  };
  border: ${({ isSelected, theme }) => 
    isSelected ? '2px solid rgba(255, 255, 255, 0.3)' : 
    `1px solid ${theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`
  };
  border-radius: ${({ theme }) => theme.borderRadius.circle};
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  box-shadow: ${({ isSelected }) => 
    isSelected ? '0 4px 15px rgba(102, 126, 234, 0.4)' : '0 2px 8px rgba(0, 0, 0, 0.1)'
  };
  
  ${({ isSelected }) => isSelected && `
    &::before {
      content: '';
      position: absolute;
      top: 15%;
      left: 20%;
      width: 25%;
      height: 25%;
      background: rgba(255, 255, 255, 0.4);
      border-radius: 50%;
      filter: blur(3px);
    }
  `}
  
  &:hover:not(:disabled) {
    background: ${({ isSelected, theme }) => 
      isSelected ? 
        'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)' : 
        theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
    };
    transform: scale(1.1);
    box-shadow: ${({ isSelected }) => 
      isSelected ? '0 6px 20px rgba(102, 126, 234, 0.6)' : '0 4px 12px rgba(0, 0, 0, 0.15)'
    };
  }
  
  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
    transform: none;
  }
`;

const ActionButtons = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.md};
`;

const SelectedNumbers = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  margin: ${({ theme }) => theme.spacing.md} 0;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const NumberBall = styled.div<{ $idx: number }>`
  width: 45px;
  height: 45px;
  border-radius: 50%;
  background: ${({ $idx: index }) => {
    const gradients = [
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    ];
    return gradients[index % gradients.length];
  }};
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 1.1rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  border: 2px solid rgba(255, 255, 255, 0.3);
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: 15%;
    left: 20%;
    width: 25%;
    height: 25%;
    background: rgba(255, 255, 255, 0.4);
    border-radius: 50%;
    filter: blur(3px);
  }
`;

interface NumberSelectorProps {
  onSelectNumbers: (numbers: number[]) => void;
  selectedNumbers?: number[];
  disabled?: boolean;
}

const REQUIRED_DIGITS = 6;

const normalizeNumbers = (input?: number[]) => {
  if (!input || input.length === 0) {
    return Array.from({ length: REQUIRED_DIGITS }, () => -1);
  }
  return Array.from({ length: REQUIRED_DIGITS }, (_, idx) =>
    typeof input[idx] === 'number' ? input[idx]! : -1
  );
};

const NumberSelector: React.FC<NumberSelectorProps> = ({ onSelectNumbers, selectedNumbers: selectedNumbersProp, disabled = false }) => {
  const digits = Array.from({ length: 10 }, (_, i) => i);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>(normalizeNumbers(selectedNumbersProp));

  const setDigitAt = (position: number, digit: number) => {
    if (disabled) return;
    setSelectedNumbers(prev => {
      const nx = [...prev];
      nx[position] = digit;
      return nx;
    });
  };

  const handleClear = () => {
    if (disabled) return;
    setSelectedNumbers(normalizeNumbers());
  };

  const onSelectNumbersRef = useRef(onSelectNumbers);
  useEffect(() => {
    onSelectNumbersRef.current = onSelectNumbers;
  }, [onSelectNumbers]);

  useEffect(() => {
    onSelectNumbersRef.current(selectedNumbers);
  }, [selectedNumbers]);

  useEffect(() => {
    if (!selectedNumbersProp) return;
    const normalized = normalizeNumbers(selectedNumbersProp);
    setSelectedNumbers((prev) => {
      const equal = normalized.every((v, i) => v === prev[i]);
      return equal ? prev : normalized;
    });
  }, [selectedNumbersProp]);

  return (
    <NumberSelectorContainer>
      <SelectorTitle>Select your Numbers</SelectorTitle>
      <SelectorDescription>
        Enter 6 digits (0–9). Digits may repeat.
      </SelectorDescription>

      {Array.from({ length: REQUIRED_DIGITS }).map((_, pos) => (
        <div key={`row-${pos}`} style={{ marginBottom: 8 }}>
          <div style={{ fontSize: '0.85rem', marginBottom: 6, opacity: 0.8 }}>Digit {pos + 1}</div>
          <DigitGrid>
            {digits.map((d) => (
              <NumberButton
                key={`d-${pos}-${d}`}
                isSelected={selectedNumbers[pos] === d}
                onClick={() => setDigitAt(pos, d)}
                disabled={disabled}
                whileTap={{ scale: 0.95 }}
              >
                {d}
              </NumberButton>
            ))}
          </DigitGrid>
        </div>
      ))}

      <ActionButtons>
        <Button 
          variant="outline" 
          onClick={handleClear}
          disabled={disabled}
        >
          Clear
        </Button>
      </ActionButtons>

      <SelectedNumbers>
        {selectedNumbers.map((d, index) => (
          <NumberBall key={`sel-${index}`} $idx={index}>{d >= 0 ? d : '•'}</NumberBall>
        ))}
      </SelectedNumbers>
    </NumberSelectorContainer>
  );
};

export default NumberSelector;