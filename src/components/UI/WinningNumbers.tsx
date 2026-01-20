import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';

interface WinningNumbersProps {
    numbers: number[];
    size?: 'small' | 'medium' | 'large';
}

const Container = styled.div`
  display: flex;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md};
  margin: ${({ theme }) => theme.spacing.xl} 0;
  flex-wrap: wrap;
  perspective: 1000px;
  
  @media (max-width: 768px) {
    gap: ${({ theme }) => theme.spacing.sm};
  }
`;

const FlipCard = styled(motion.div) <{ $number: number; size: string }>`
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
  position: relative;
  transform-style: preserve-3d;
`;

const Ball = styled.div<{ $number: number; size: string }>`
  width: 100%;
  height: 100%;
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
  background: ${({ $number }) => {
        const colors = [
            '#e91e63', // Rosa - 1
            '#9c27b0', // Púrpura - 5  
            '#2196f3', // Azul - 2
            '#4caf50', // Verde - 3
            '#ff9800', // Naranja - 4
            '#f44336', // Rojo - 7
        ];
        return colors[($number - 1) % colors.length];
    }};
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
  border: 3px solid rgba(255, 255, 255, 0.2);
  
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
`;

const WinningNumbers: React.FC<WinningNumbersProps> = ({ numbers, size = 'medium' }) => {
    // Staggered reveal effect
    return (
        <Container>
            {numbers.map((number, index) => (
                <FlipCard
                    key={`${index}-${number}`}
                    $number={number}
                    size={size}
                    initial={{ rotateX: 180, opacity: 0 }}
                    animate={{ rotateX: 0, opacity: 1 }}
                    transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 20,
                        delay: index * 0.2 // Stagger delay
                    }}
                >
                    <Ball $number={number} size={size}>
                        {number}
                    </Ball>
                </FlipCard>
            ))}
        </Container>
    );
};

export default WinningNumbers;
