import React from 'react';
import styled from 'styled-components';
import Card from '../UI/Card';
import PrizeDistributionChart from '../Charts/PrizeDistributionChart';
import TicketNumber from '../TicketNumber';
import BuyTicketsButton from '../BuyTicketsButton';

const HowToPlayContainer = styled.div`
  max-width: 900px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing.lg};
  
  @media (min-width: 768px) {
    padding: ${({ theme }) => theme.spacing.xl};
  }
`;

const PageHeader = styled.div`
  text-align: center;
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const PageTitle = styled.h1`
  color: ${({ theme }) => theme.colors.primary};
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: ${({ theme }) => theme.spacing.md};
  
  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const PageSubtitle = styled.p`
  font-size: 1.125rem;
  color: ${({ theme }) => theme.colors.secondary};
  opacity: 0.8;
`;

const StyledCard = styled(Card)`
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  padding: ${({ theme }) => theme.spacing.lg};
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: ${({ theme }) => theme.shadows.lg};
  }
`;

const StepHeader = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const StepNumber = styled.div`
  background: linear-gradient(135deg, #0FF000 0%, #0BB000 100%);
  color: white;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  font-weight: bold;
  flex-shrink: 0;
  margin-right: ${({ theme }) => theme.spacing.md};
`;

const StepTitle = styled.h2`
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
`;

const StepText = styled.p`
  line-height: 1.6;
  margin-bottom: ${({ theme }) => theme.spacing.md};
  color: ${({ theme }) => theme.colors.text};
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const SecondaryText = styled.p`
  line-height: 1.6;
  color: ${({ theme }) => theme.colors.secondary};
  opacity: 0.8;
`;

const ImportantNote = styled.div`
  background-color: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255, 215, 0, 0.1)' : 'rgba(255, 215, 0, 0.15)'
  };
  border-left: 4px solid #ffd700;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => theme.spacing.lg};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const ImportantTitle = styled.h3`
  color: #ffa500;
  font-size: 1.3rem;
  font-weight: 700;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const ImportantText = styled.p`
  font-weight: 600;
  font-size: 1rem;
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const List = styled.ul`
  list-style: none;
  padding-left: 1.5rem;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const ListItem = styled.li`
  font-size: 0.9375rem;
  margin-bottom: ${({ theme }) => theme.spacing.sm};
  
  strong {
    color: ${({ theme }) => theme.colors.primary};
  }
`;

const NoteBox = styled.div`
  font-weight: 600;
  background: rgba(255, 215, 0, 0.1);
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  margin-top: ${({ theme }) => theme.spacing.md};
`;

const ExampleSection = styled.div`
  background: ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(15, 240, 0, 0.05)' : 'rgba(15, 240, 0, 0.05)'
  };
  border: 2px dashed ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.lg};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  text-align: center;
`;

const NumbersRow = styled.div`
  display: flex;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  flex-wrap: wrap;
`;

const ExampleTitle = styled.h3`
  font-size: 1.3rem;
  font-weight: 700;
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  text-align: center;
`;

const ExampleText = styled.p`
  margin-bottom: ${({ theme }) => theme.spacing.md};
  text-align: center;
  color: ${({ theme }) => theme.colors.secondary};
  opacity: 0.8;
`;

const CTASection = styled.div`
  background: linear-gradient(135deg, rgba(15, 240, 0, 0.1) 0%, rgba(11, 176, 0, 0.05) 100%);
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.xl};
  text-align: center;
`;

const CTATitle = styled.h2`
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const CTAText = styled.p`
  font-size: 1rem;
  color: ${({ theme }) => theme.colors.secondary};
  opacity: 0.8;
  margin-bottom: ${({ theme }) => theme.spacing.lg};
`;

const PrizeText = styled.p`
  line-height: 1.6;
  text-align: center;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primary};
  margin-top: ${({ theme }) => theme.spacing.lg};
`;


const HowToPlay: React.FC = () => {
  return (
    <HowToPlayContainer>
      <PageHeader>
        <PageTitle>¿How to play?</PageTitle>
        <PageSubtitle>Learn to participate in the Nexus Lottery in 5 simple steps</PageSubtitle>
      </PageHeader>
      
      <StyledCard>
        <StepHeader>
          <StepNumber>1</StepNumber>
          <StepTitle>Connect your Wallet</StepTitle>
        </StepHeader>
        <StepText>
          First, you need to connect your wallet compatible with BSC (like MetaMask, Trust Wallet, etc.) to our platform. 
          Click the "Connect Wallet" button in the top right corner and select your wallet provider.
        </StepText>
        <SecondaryText>
          Make sure your wallet is configured for Binance Smart Chain (BSC) and has USDT (BEP-20) tokens available.
        </SecondaryText>
      </StyledCard>
      
      <StyledCard>
        <StepHeader>
          <StepNumber>2</StepNumber>
          <StepTitle>Buy Lottery Tickets</StepTitle>
        </StepHeader>
        <StepText>
          Each ticket costs 5 USDT. You can buy as many tickets as you want, as long as you have enough USDT in your wallet.
        </StepText>
        <SecondaryText>
          The first time you buy a ticket, you will need to approve the spending of USDT for our lottery contract. 
          This is a one-time security step required by the blockchain.
        </SecondaryText>
      </StyledCard>
      
      <StyledCard>
        <StepHeader>
          <StepNumber>3</StepNumber>
          <StepTitle>Wait for the Draw</StepTitle>
        </StepHeader>
        <StepText>
          The lottery draw occurs automatically at regular intervals. You can see the countdown timer on the homepage.
        </StepText>
        <SecondaryText>
          All draws are conducted using Chainlink VRF (Verifiable Random Function) to ensure a fair and transparent selection of winners.
        </SecondaryText>
      </StyledCard>
      
      <StyledCard>
        <StepHeader>
          <StepNumber>4</StepNumber>
          <StepTitle>Verify your Winnings</StepTitle>
        </StepHeader>
        <StepText>
          After the draw, the winning tickets are automatically identified. If you have a winning ticket, 
          you need to claim your prize manually in the "My Tickets" section on the homepage.
        </StepText>
        <SecondaryText>
          You can verify your tickets and their status in the "My Tickets" section on the homepage.
        </SecondaryText>
      </StyledCard>
      
      <StyledCard>
        <StepHeader>
          <StepNumber>5</StepNumber>
          <StepTitle>Prize Distribution</StepTitle>
        </StepHeader>
        <StepText>
          The lottery distributes prizes based on the number of consecutive numbers guessed from left to right:
        </StepText>
        
        <PrizeDistributionChart />
        
        <PrizeText>
          The more tickets sold, the bigger the prize pool!
        </PrizeText>
      </StyledCard>
      
      <ImportantNote>
        <ImportantTitle>⚠️ Important</ImportantTitle>
        <ImportantText>
          The prize distribution is designed to reward players who guess 2 or more numbers:
        </ImportantText>
        <List>
          <ListItem><strong>• 6 numbers guessed:</strong> 50% of the prize pool (Jackpot!)</ListItem>
          <ListItem><strong>• 5 numbers guessed:</strong> 20% of the prize pool</ListItem>
          <ListItem><strong>• 4 numbers guessed:</strong> 15% of the prize pool</ListItem>
          <ListItem><strong>• 3 numbers guessed:</strong> 10% of the prize pool</ListItem>
          <ListItem><strong>• 2 numbers guessed:</strong> 3% of the prize pool</ListItem>
          <ListItem><strong>• 1 number guessed:</strong> 2% of the prize pool</ListItem>
        </List>
        <NoteBox>
          <strong>Note:</strong>The more tickets sold, the bigger the jackpot!
        </NoteBox>
      </ImportantNote>

      <ExampleSection>
        <ExampleTitle>📊 Example of Ticket Numbers</ExampleTitle>
        <ExampleText>
          This is how the numbers look on a lottery ticket:
        </ExampleText>
        <NumbersRow>
          <TicketNumber number={1} size="large" isSelected />
          <TicketNumber number={2} size="large" isSelected />
          <TicketNumber number={3} size="large" isSelected />
          <TicketNumber number={4} size="large" isSelected />
          <TicketNumber number={5} size="large" isSelected />
          <TicketNumber number={6} size="large" isSelected />
        </NumbersRow>
      </ExampleSection>

      <CTASection>
        <CTATitle>Ready to play? 🎮</CTATitle>
        <CTAText>
          Connect your wallet and buy your tickets to have the opportunity to win big prizes
        </CTAText>
        <BuyTicketsButton />
      </CTASection>
    </HowToPlayContainer>
  );
};

export default HowToPlay;