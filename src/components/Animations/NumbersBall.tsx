import React from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';

export type BallColor = 'pink' | 'lilac' | 'teal' | 'aqua' | 'green' | 'yellow';

interface BallWithNumberProps {
  number: string;
  size?: string;
  fontSize?: string;
  color?: BallColor;
  rotationTransform?: number;
}

const colorMap: Record<BallColor, { bg: string; shadow: string }> = {
  pink: { bg: '#FF69B4', shadow: '#FF1493' },
  lilac: { bg: '#DDA0DD', shadow: '#BA55D3' },
  teal: { bg: '#008080', shadow: '#004D4D' },
  aqua: { bg: '#00CED1', shadow: '#008B8B' },
  green: { bg: '#32CD32', shadow: '#228B22' },
  yellow: { bg: '#FFD700', shadow: '#FFA500' },
};

const Ball = styled(motion.div)<{ 
  $size: string; 
  $color: BallColor;
  $rotation?: number;
}>`
  width: ${props => props.$size};
  height: ${props => props.$size};
  border-radius: 50%;
  background: radial-gradient(
    circle at 30% 30%,
    ${props => colorMap[props.$color].bg},
    ${props => colorMap[props.$color].shadow}
  );
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 
    0 4px 8px rgba(0, 0, 0, 0.3),
    inset -2px -2px 4px rgba(0, 0, 0, 0.4),
    inset 2px 2px 4px rgba(255, 255, 255, 0.4);
  position: relative;
  transform: ${props => props.$rotation ? `rotate(${props.$rotation}deg)` : 'none'};
  
  &::before {
    content: '';
    position: absolute;
    top: 10%;
    left: 15%;
    width: 30%;
    height: 30%;
    border-radius: 50%;
    background: radial-gradient(
      circle at center,
      rgba(255, 255, 255, 0.8),
      rgba(255, 255, 255, 0)
    );
  }
`;

const Number = styled.span<{ $fontSize: string }>`
  color: white;
  font-size: ${props => props.$fontSize};
  font-weight: 900;
  text-shadow: 
    1px 1px 2px rgba(0, 0, 0, 0.5),
    0 0 5px rgba(0, 0, 0, 0.3);
  z-index: 1;
  user-select: none;
`;

export const BallWithNumber: React.FC<BallWithNumberProps> = ({
  number,
  size = '48px',
  fontSize = '24px',
  color = 'green',
  rotationTransform = 0,
}) => {
  return (
    <Ball
      $size={size}
      $color={color}
      $rotation={rotationTransform}
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: rotationTransform }}
      transition={{
        type: 'spring',
        stiffness: 260,
        damping: 20,
        delay: 0.1,
      }}
      whileHover={{ scale: 1.1 }}
    >
      <Number $fontSize={fontSize}>{number}</Number>
    </Ball>
  );
};

export default BallWithNumber;
