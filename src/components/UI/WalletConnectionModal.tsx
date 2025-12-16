import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import Button from './Button';
import Card from './Card';
import { isMobile, getAvailableMobileWallets, getAvailableDesktopWallets, openWalletDeepLink } from '../../utils/mobileWallet';

interface WalletConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnect: () => void;
  isConnecting?: boolean;
}

const ModalOverlay = styled.div<{ isOpen: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.7);
  display: ${({ isOpen }) => (isOpen ? 'flex' : 'none')};
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: ${({ theme }) => theme.spacing.md};
`;

const ModalContent = styled(Card)`
  max-width: 450px;
  width: 100%;
  padding: ${({ theme }) => theme.spacing.md};
  position: relative;
  animation: slideIn 0.3s ease;
  max-height: 90vh;
  overflow-y: auto;
  
  @media (min-width: 480px) {
    padding: ${({ theme }) => theme.spacing.xl};
  }

  @keyframes slideIn {
    from {
      transform: translateY(-20px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
`;

const CloseButton = styled.button`
  position: absolute;
  top: ${({ theme }) => theme.spacing.md};
  right: ${({ theme }) => theme.spacing.md};
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.text};
  opacity: 0.6;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 1;
  }
`;

const Title = styled.h2`
  color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  font-size: 1.5rem;
  font-weight: 700;
`;

const Description = styled.p`
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  font-size: 0.95rem;
  line-height: 1.5;
`;

const WalletOption = styled.div<{ $isInstalled?: boolean }>`
  display: flex;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.md};
  border: 2px solid ${({ theme, $isInstalled }) => 
    $isInstalled ? theme.colors.primary : theme.colors.cardBorder
  };
  border-radius: ${({ theme }) => theme.borderRadius.md};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 60px;
  
  @media (min-width: 480px) {
    min-height: 70px;
  }

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    background-color: ${({ theme }) => 
      theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)'
    };
    transform: translateY(-2px);
  }

  &:active {
    transform: translateY(0);
  }

  &:last-child {
    margin-bottom: 0;
  }
`;

const WalletIcon = styled.div`
  width: 48px;
  height: 48px;
  margin-right: ${({ theme }) => theme.spacing.md};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
`;

const WalletInfo = styled.div`
  flex: 1;
`;

const WalletName = styled.div`
  font-weight: 600;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 4px;
`;

const WalletDescription = styled.div`
  font-size: 0.85rem;
  color: ${({ theme }) => theme.colors.text};
`;

const LoadingSpinner = styled.div`
  border: 3px solid ${({ theme }) => theme.colors.cardBorder};
  border-top: 3px solid ${({ theme }) => theme.colors.primary};
  border-radius: 50%;
  width: 24px;
  height: 24px;
  animation: spin 1s linear infinite;

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;

const WalletConnectionModal: React.FC<WalletConnectionModalProps> = ({
  isOpen,
  onClose,
  onConnect,
  isConnecting = false,
}) => {
  const [mobileWallets, setMobileWallets] = useState(getAvailableMobileWallets());
  const [desktopWallets, setDesktopWallets] = useState(getAvailableDesktopWallets());
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  
  useEffect(() => {
    setIsMobileDevice(isMobile());
    // Refresh wallet list periodically to detect newly installed wallets
    const updateWallets = () => {
      if (isMobile()) {
        setMobileWallets(getAvailableMobileWallets());
      } else {
        setDesktopWallets(getAvailableDesktopWallets());
      }
    };
    
    updateWallets();
    const interval = setInterval(updateWallets, 2000); // Check every 2 seconds
    
    return () => clearInterval(interval);
  }, []);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isConnecting) {
      onClose();
    }
  };

  const handleWalletClick = async (walletId?: string) => {
    if (isConnecting) return;
    
    if (isMobileDevice && walletId) {
      // On mobile, try deep link
      const wallet = mobileWallets.find(w => w.id === walletId);
      if (wallet) {
        if (wallet.isInstalled) {
          // Wallet installed, open deep link and try to connect
          openWalletDeepLink(wallet);
          // Give wallet time to open, then try connection
          setTimeout(() => {
            onConnect();
          }, 1500);
        } else {
          // Wallet not installed, open download page
          window.open(wallet.downloadUrl, '_blank', 'noopener,noreferrer');
          // Don't try to connect if wallet is not installed
        }
      }
    } else {
      // Desktop: handle different wallet types
      if (walletId) {
        const wallet = desktopWallets.find(w => w.id === walletId);
        if (wallet) {
          if (wallet.isInstalled) {
            // Wallet installed, try to connect
            if (walletId === 'binance' && (window as any).BinanceChain) {
              // Binance Chain Wallet
              try {
                await (window as any).BinanceChain.request({ method: 'eth_requestAccounts' });
                onConnect();
              } catch (error) {
                console.error('Failed to connect Binance Wallet:', error);
              }
            } else if (walletId === 'walletconnect') {
              // WalletConnect - would need additional setup
              alert('WalletConnect requires additional setup. For now, use MetaMask or another installed wallet.');
            } else {
              // MetaMask, Trust Wallet, etc. - use standard connection
              onConnect();
            }
          } else {
            // Wallet not installed, open download page
            window.open(wallet.downloadUrl, '_blank', 'noopener,noreferrer');
          }
        }
      } else {
        // Default: standard connection (MetaMask)
        onConnect();
      }
    }
  };

  return (
    <ModalOverlay isOpen={isOpen} onClick={handleOverlayClick}>
      <ModalContent>
        <CloseButton onClick={onClose} disabled={isConnecting}>&times;</CloseButton>
        
        <Title>Connect Wallet</Title>
        <Description>
          {isMobileDevice 
            ? 'Select your wallet to connect'
            : 'Select your wallet to connect to Nexus Lottery'
          }
        </Description>

        {isMobileDevice ? (
          // Show mobile wallets
          <>
            {mobileWallets.map((wallet) => (
              <WalletOption 
                key={wallet.id}
                $isInstalled={wallet.isInstalled}
                onClick={() => handleWalletClick(wallet.id)}
              >
                <WalletIcon>{wallet.icon}</WalletIcon>
                <WalletInfo>
                  <WalletName>
                    {wallet.name}
                    {wallet.isInstalled && (
                      <span style={{ 
                        marginLeft: '8px', 
                        fontSize: '0.7rem', 
                        color: '#0FF000',
                        fontWeight: 'normal'
                      }}>
                        Installed
                      </span>
                    )}
                  </WalletName>
                  <WalletDescription>
                    {wallet.isInstalled 
                      ? 'Tap to connect'
                      : 'Tap to download'
                    }
                  </WalletDescription>
                </WalletInfo>
                {isConnecting && wallet.id === 'metamask' && <LoadingSpinner />}
              </WalletOption>
            ))}
          </>
        ) : (
          // Desktop: show all available wallets
          <>
            {desktopWallets.map((wallet) => (
              <WalletOption 
                key={wallet.id}
                $isInstalled={wallet.isInstalled}
                onClick={() => handleWalletClick(wallet.id)}
              >
                <WalletIcon>{wallet.icon}</WalletIcon>
                <WalletInfo>
                  <WalletName>
                    {wallet.name}
                    {wallet.isInstalled && (
                      <span style={{ 
                        marginLeft: '8px', 
                        fontSize: '0.7rem', 
                        color: '#0FF000',
                        fontWeight: 'normal'
                      }}>
                        Installed
                      </span>
                    )}
                  </WalletName>
                  <WalletDescription>
                    {wallet.isInstalled 
                      ? 'Connect using ' + wallet.name
                      : wallet.id === 'walletconnect'
                        ? 'Connect using WalletConnect'
                        : 'Download ' + wallet.name
                    }
                  </WalletDescription>
                </WalletInfo>
                {isConnecting && wallet.id === 'metamask' && <LoadingSpinner />}
              </WalletOption>
            ))}
          </>
        )}
      </ModalContent>
    </ModalOverlay>
  );
};

export default WalletConnectionModal;

