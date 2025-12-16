import React, { useState } from 'react';
import styled from 'styled-components';
import Card from '../UI/Card';
import { motion, AnimatePresence } from 'framer-motion';

const FAQContainer = styled.div`
  max-width: 800px;
  margin: 0 auto;
`;

const PageTitle = styled.h1`
  color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  text-align: center;
`;

const FAQCard = styled(Card)`
  margin-bottom: ${({ theme }) => theme.spacing.md};
  overflow: hidden;
`;

const QuestionHeader = styled.div`
  padding: ${({ theme }) => theme.spacing.md};
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  user-select: none;
`;

const Question = styled.h3`
  margin: 0;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.1rem;
`;

const ToggleIcon = styled(motion.div)`
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.colors.primary};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 1rem;
  font-weight: bold;
`;

const AnswerContainer = styled(motion.div)`
  padding: 0 ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.md};
  border-top: 1px solid ${({ theme }) => 
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
  };
`;

const Answer = styled.p`
  line-height: 1.6;
  margin: ${({ theme }) => theme.spacing.md} 0;
`;

interface FAQItemProps {
  question: string;
  answer: React.ReactNode;
}

// Componente auxiliar para manejar AnimatePresence
const AnimatePresenceWrapper = ({ children }: { children: React.ReactNode }) => (
  // @ts-ignore - Ignoramos el error de tipado en AnimatePresence
  <AnimatePresence>{children}</AnimatePresence>
);

const FAQItem: React.FC<FAQItemProps> = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <FAQCard>
      <QuestionHeader onClick={() => setIsOpen(!isOpen)}>
        <Question>{question}</Question>
        <ToggleIcon
          animate={{ rotate: isOpen ? 45 : 0 }}
          transition={{ duration: 0.2 }}
          initial={{ rotate: 0 }}
        >
          {isOpen ? '×' : '+'}
        </ToggleIcon>
      </QuestionHeader>
      
      <div>
        <AnimatePresenceWrapper>
          {isOpen && (
            <AnswerContainer
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Answer>{answer}</Answer>
            </AnswerContainer>
          )}
        </AnimatePresenceWrapper>
      </div>
    </FAQCard>
  );
};

const FAQ: React.FC = () => {
  const faqItems = [
    {
      question: "What is Nexus Lottery?",
      answer: "Nexus Lottery is a decentralized lottery platform that works on Binance Smart Chain (BSC). Players can buy tickets with USDT (BEP-20) tokens and have the opportunity to win prizes in multiple tiers."
    },
    {
      question: "What are the prize tiers?",
      answer: (
        <>
          The lottery has <strong>5 prize tiers</strong> based on consecutive matches from left to right:
          <br />• <strong>6 numbers:</strong> 50% of the prize pool (Jackpot!) 🏆
          <br />• <strong>5 numbers:</strong> 20% of the prize pool
          <br />• <strong>4 numbers:</strong> 15% of the prize pool
          <br />• <strong>3 numbers:</strong> 10% of the prize pool
          <br />• <strong>2 numbers:</strong> 3% of the prize pool
          <br />• <strong>1 number:</strong> 2% of the prize pool
          <br /><br />
          <strong>Important:</strong> The numbers must match in the same order, consecutively from left to right.
        </>
      )
    },
    {
      question: "How do notifications work?",
      answer: (
        <>
          The platform can notify you in real time about:
          <br />• 🎰 Draws completed with winning numbers
          <br />• 🎫 Confirmation of ticket purchase
          <br />• 🏆 When you win a prize
          <br />• 💰 When you claim a prize successfully
          <br /><br />
          <strong>To activate them:</strong> The browser will ask for permission the first time. Accept to receive instant updates even if you don't have the page open.
        </>
      )
    },
    {
      question: "How do I claim my prize?",
      answer: (
        <>
          <strong>Step 1:</strong> Go to the "🎁 Your Unclaimed Prizes" section in homepage
          <br />
          <strong>Step 2:</strong> Search for tickets marked as "Winner"
          <br />
          <strong>Step 3:</strong> Click the "Claim All" button
          <br />
          <strong>Step 4:</strong> Confirm the transaction in your wallet
          <br />
          <strong>Step 5:</strong> Ready! Your prizes will be credited to your wallet immediately
          <br /><br />
        </>
      )
    },
    {
      question: "What is the price of the tickets?",
      answer: (
        <>
          The base price of each ticket is <strong>5 USDT</strong>.
          <br /><br />
          <strong>Volume discounts:</strong>
          <br />• 5 tickets: 0.40% discount
          <br />• 10 tickets: 0.91% discount
          <br />• 20 tickets: 1.92% discount
          <br />• 50 tickets: 4.95% discount
          <br />• 100 tickets: 10% discount
          <br /><br />
          The discounts are applied automatically at the time of purchase.
        </>
      )
    },
    {
      question: "How are the winners selected?",
      answer: "The winners are selected using Chainlink VRF (Verifiable Random Function), which provides cryptographically secure random numbers that cannot be manipulated by anyone, including the lottery operators. The draw is 100% transparent and verifiable on the blockchain."
    },
    {
      question: "How often are the draws conducted?",
      answer: "The draws are conducted automatically at regular intervals. You can see the countdown timer for the next draw on the main page. Additionally, you will receive a notification when a draw is completed."
    },
    {
      question: "How will I know if I have won?",
      answer: (
        <>
          There are <strong>3 ways</strong> to know:
          <br /><br />
          <strong>1. Notification:</strong> You will receive an alert if you win
          <br />
          <strong>2. My Unclaimed Prizes Page:</strong> You will see the "🏆 Winner" status and the amount
          <br />
          <strong>3. Automatic Update:</strong> The interface is updated in real time after each draw
          <br /><br />
          You don't need to refresh the page, everything is updated automatically!
        </>
      )
    },
    {
      question: "What happens if no one wins the jackpot?",
      answer: "If no one matches the 6 numbers, the jackpot will accumulate for the next draw, making the jackpot grow! You can see the accumulated jackpot on the main page."
    },
    {
      question: "Is there a limit on the number of tickets I can buy?",
      answer: "You can buy up to 100 tickets per transaction in the interface. For more tickets, simply perform multiple transactions. Remember that buying more tickets in a single transaction gives you additional discounts."
    },
    {
      question: "Is the platform secure?",
      answer: (
        <>
          <strong>Yes, very secure:</strong>
          <br /><br />
          ✅ Contracts based on OpenZeppelin
          <br />
          ✅ Chainlink VRF for verifiable randomness
          <br />
          ✅ Rate limiting anti-spam
          <br />
          ✅ Multilayer transaction validation
          <br />
          ✅ Non-custodial (self-custody) - you control your funds
          <br />
          ✅ Verifiable code on BSCScan
          <br /><br />
          However, always keep your private keys secure.
        </>
      )
    },
    {
      question: "What blockchain does the lottery use?",
      answer: "The lottery works on Binance Smart Chain (BSC Mainnet), which offers fast transactions (3-5 seconds) and very low fees (cents of a dollar) compared to other blockchains like Ethereum."
    },
    {
      question: "What happens if I lose my private keys?",
      answer: "If you lose access to your wallet, we can't help you recover your tickets or prizes. The platform is decentralized and non-custodial, which means that only you have access to your funds. Always keep your private keys and recovery phrases in a secure place, preferably offline."
    },
    {
      question: "How do the ticket numbers work?",
      answer: "Each ticket consists of 6 digits (0-9). The winning number also has 6 digits. To win, your numbers must match consecutively from the left. For example, if the winning number is 123456 and your ticket is 123789, you have 3 consecutive matches."
    },
    {
      question: "Can I choose my own numbers?",
      answer: "Yes, you can manually select each digit of your ticket (0-9 for each position) or use the random number generation function to let the system choose random numbers for you."
    },
    {
      question: "Do I need to approve USDT before buying tickets?",
      answer: "Yes, the first time you buy tickets you will need to approve the lottery contract to spend your USDT tokens. This is a one-time transaction. After approval, you can buy tickets directly."
    }
  ];

  return (
    <FAQContainer>
      <PageTitle>Frequently Asked Questions</PageTitle>
      
      {faqItems.map((item, index) => (
        <FAQItem 
          key={index} 
          question={item.question} 
          answer={item.answer} 
        />
      ))}
    </FAQContainer>
  );
};

export default FAQ;