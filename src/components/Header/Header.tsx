import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { config, updateNetworkConfig, isProduction, isDevelopment, canSwitchNetwork } from '../../config/environment';
import logo from '../../../Logo.png';

// Safe motion import with fallback
let motion: any, AnimatePresence: any;
try {
  const framerMotion = require('framer-motion');
  motion = framerMotion.motion;
  AnimatePresence = framerMotion.AnimatePresence;
} catch (error) {
  // Fallback to regular HTML elements if framer-motion fails
  motion = {
    div: 'div',
    button: 'button',
    header: 'header'
  };
  AnimatePresence = ({ children }: { children: React.ReactNode }) => <>{children}</>;
}
import { Link, useLocation } from 'react-router-dom';
import Button from '../UI/Button';
import WalletConnectionModal from '../UI/WalletConnectionModal';
import { useWeb3 } from '../../hooks';
import { formatAddress } from '../../utils/web3';
import { ThemeMode } from '../../theme/theme';

const HeaderContainer = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  background-color: ${({ theme }) => theme.colors.background};
  box-shadow: 0 2px 10px ${({ theme }) => theme.colors.shadow};
  position: sticky;
  top: 0;
  z-index: 100;
  min-height: 56px;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.xs};
  
  @media (min-width: 480px) {
    padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
    min-height: 60px;
    flex-wrap: nowrap;
  }
  
  @media (min-width: 768px) {
    padding: ${({ theme }) => theme.spacing.md};
    min-height: 70px;
  }
  
  @media (min-width: 1024px) {
    padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.lg};
    min-height: 80px;
  }
`;

const Logo = styled(motion.div)`
  display: flex;
  align-items: center;
  font-size: 1rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primary};
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  
  @media (min-width: 480px) {
    font-size: 1.25rem;
  }
  
  @media (min-width: 768px) {
    font-size: 1.5rem;
  }
  
  @media (min-width: 1024px) {
    font-size: 1.75rem;
  }
`;

const LogoIcon = styled.img`
  width: 28px;
  height: 28px;
  margin-right: ${({ theme }) => theme.spacing.xs};
  flex-shrink: 0;
  
  @media (min-width: 480px) {
    width: 32px;
    height: 32px;
  }
  
  @media (min-width: 768px) {
    margin-right: ${({ theme }) => theme.spacing.sm};
    width: 36px;
    height: 36px;
  }
  
  @media (min-width: 1024px) {
    width: 40px;
    height: 40px;
  }
`;

const NavContainer = styled.nav`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  flex-wrap: wrap;
  
  @media (min-width: 480px) {
    gap: ${({ theme }) => theme.spacing.sm};
  }
  
  @media (min-width: 768px) {
    gap: ${({ theme }) => theme.spacing.md};
    flex-wrap: nowrap;
  }
`;

const NavLinks = styled.div`
  display: none;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-right: ${({ theme }) => theme.spacing.md};

  @media (min-width: 768px) {
    display: flex;
    gap: ${({ theme }) => theme.spacing.md};
    margin-right: ${({ theme }) => theme.spacing.lg};
  }
`;

const NavLink = styled(Link) <{ $active?: boolean }>`
  color: ${({ theme, $active }) => $active ? theme.colors.primary : theme.colors.text};
  font-weight: ${({ $active }) => $active ? '600' : '400'};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  transition: ${({ theme }) => theme.transition};
  text-decoration: none;

  &:hover {
    background-color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
  }
`;

const AccountInfo = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  background-color: ${({ theme }) => theme.colors.cardBackground};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: 0.75rem;
  
  @media (min-width: 480px) {
    font-size: 0.8rem;
  }
  
  @media (min-width: 768px) {
    gap: ${({ theme }) => theme.spacing.sm};
    padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
    font-size: 0.9rem;
  }
`;

const AccountAddress = styled.span`
  max-width: 60px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  
  @media (min-width: 480px) {
    max-width: 80px;
  }
  
  @media (min-width: 768px) {
    max-width: 120px;
  }
  
  @media (min-width: 1024px) {
    max-width: 150px;
  }
`;

const NetworkBadge = styled.div<{ $isCorrectNetwork: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  background-color: ${({ theme, $isCorrectNetwork }) =>
    $isCorrectNetwork ? 'rgba(0, 255, 0, 0.1)' : 'rgba(255, 0, 0, 0.1)'
  };
  color: ${({ theme, $isCorrectNetwork }) =>
    $isCorrectNetwork ? theme.colors.primary : '#ff0000'
  };
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: 0.7rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: ${({ $isCorrectNetwork }) => $isCorrectNetwork ? 'default' : 'pointer'};
  
  @media (min-width: 480px) {
    font-size: 0.75rem;
  }
  
  @media (min-width: 768px) {
    font-size: 0.8rem;
  }
`;

const NetworkDot = styled.div<{ $isCorrectNetwork: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: ${({ $isCorrectNetwork }) =>
    $isCorrectNetwork ? '#00ff00' : '#ff0000'
  };
`;

const NetworkSelector = styled.div`
  position: relative;
  display: inline-block;
`;

const NetworkSelectButton = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.sm}`};
  background-color: ${({ theme }) => theme.colors.cardBackground};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 32px;
  
  @media (min-width: 480px) {
    font-size: 0.8rem;
  }
  
  &:hover {
    background-color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;

const NetworkDropdown = styled.div<{ $isOpen: boolean }>`
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  background-color: ${({ theme }) => theme.colors.cardBackground};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  box-shadow: ${({ theme }) => theme.shadows.lg};
  min-width: 180px;
  z-index: 1000;
  display: ${({ $isOpen }) => $isOpen ? 'block' : 'none'};
  overflow: hidden;
`;

const NetworkOption = styled.div<{ $isActive: boolean }>`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  cursor: pointer;
  transition: all 0.2s ease;
  background-color: ${({ theme, $isActive }) =>
    $isActive ? (theme.mode === 'dark' ? 'rgba(15, 240, 0, 0.1)' : 'rgba(15, 240, 0, 0.05)') : 'transparent'
  };
  color: ${({ theme, $isActive }) =>
    $isActive ? theme.colors.primary : theme.colors.text
  };
  font-weight: ${({ $isActive }) => $isActive ? '600' : '400'};
  
  &:hover {
    background-color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
  }
  
  &:first-child {
    border-top-left-radius: ${({ theme }) => theme.borderRadius.md};
    border-top-right-radius: ${({ theme }) => theme.borderRadius.md};
  }
  
  &:last-child {
    border-bottom-left-radius: ${({ theme }) => theme.borderRadius.md};
    border-bottom-right-radius: ${({ theme }) => theme.borderRadius.md};
  }
`;

const ThemeToggle = styled(motion.button)`
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.25rem;
  padding: ${({ theme }) => theme.spacing.xs};
  display: flex;
  align-items: center;
  justify-content: center;
  transition: ${({ theme }) => theme.transition};
  min-width: 44px;
  min-height: 44px;
  
  @media (min-width: 768px) {
    font-size: 1.5rem;
    min-width: auto;
    min-height: auto;
  }
  
  &:hover {
    background-color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
    border-radius: ${({ theme }) => theme.borderRadius.circle};
  }
`;

const MobileMenuButton = styled(motion.button)`
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.5rem;
  padding: ${({ theme }) => theme.spacing.xs};
  min-width: 44px;
  min-height: 44px;
  transition: ${({ theme }) => theme.transition};
  
  @media (min-width: 768px) {
    display: none;
  }
  
  &:hover {
    background-color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
    border-radius: ${({ theme }) => theme.borderRadius.circle};
  }
`;

const MobileMenu = styled(motion.div) <{ isOpen: boolean }>`
  position: fixed;
  top: 60px;
  left: 0;
  right: 0;
  background-color: ${({ theme }) => theme.colors.background};
  box-shadow: 0 4px 20px ${({ theme }) => theme.colors.shadow};
  z-index: 99;
  padding: ${({ theme }) => theme.spacing.md};
  display: ${({ isOpen }) => isOpen ? 'flex' : 'none'};
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
  
  @media (min-width: 768px) {
    display: none;
  }
`;

const MobileNavLink = styled(Link) <{ $active?: boolean }>`
  color: ${({ theme, $active }) => $active ? theme.colors.primary : theme.colors.text};
  font-weight: ${({ $active }) => $active ? '600' : '400'};
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  transition: ${({ theme }) => theme.transition};
  text-decoration: none;
  text-align: center;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background-color: ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
  }
`;

interface HeaderProps {
  toggleTheme: () => void;
  currentTheme?: ThemeMode;
}

const Header: React.FC<HeaderProps> = ({ toggleTheme, currentTheme = 'light' }) => {
  const {
    account,
    active,
    loading,
    error,
    connectWallet,
    disconnectWallet,
    switchToCorrectNetwork,
    networkInfo
  } = useWeb3();

  const [showWalletModal, setShowWalletModal] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showNetworkSelector, setShowNetworkSelector] = useState(false);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024);
  const location = useLocation();

  // Track window width for responsive behavior
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close network selector when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showNetworkSelector && !target.closest('[data-network-selector]')) {
        setShowNetworkSelector(false);
      }
    };

    if (showNetworkSelector) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showNetworkSelector]);

  // Handle wallet connection
  const handleConnectWallet = () => {
    setShowWalletModal(true);
  };

  // Handle wallet connection from modal
  const handleWalletConnect = async () => {
    try {
      setIsConnecting(true);
      await connectWallet();
      setShowWalletModal(false);
    } catch (e) {
      console.error('Failed to connect wallet:', e);
    } finally {
      setIsConnecting(false);
    }
  };

  // Handle network switch
  const handleSwitchNetwork = async () => {
    try {
      await switchToCorrectNetwork();
    } catch (error) {
      console.error('Failed to switch network:', error);
    }
  };

  // Handle wallet disconnect
  const handleDisconnect = async () => {
    if (isDisconnecting) return; // Prevent double click

    setIsDisconnecting(true);
    try {
      await disconnectWallet();
      // Force UI update by clearing local state
      setShowWalletModal(false);
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
    } finally {
      setIsDisconnecting(false);
    }
  };

  // Handle network change (mainnet/testnet)
  const handleNetworkChange = async (newChainId: number) => {
    // 🔒 SECURITY: Block network switching in production
    if (isProduction()) {
      console.warn('Network switching is disabled in production');
      return;
    }

    // 🔒 SECURITY: Block mainnet in development
    if (isDevelopment() && newChainId === 56) {
      alert('Mainnet is not available in development mode. Use testnet only.');
      return;
    }

    if (newChainId === config.chainId) {
      setShowNetworkSelector(false);
      return;
    }

    try {
      setShowNetworkSelector(false);

      // Update network configuration
      updateNetworkConfig(newChainId);

      // If wallet is connected, try to switch network
      if (active && account) {
        try {
          await switchToCorrectNetwork();
        } catch (switchError) {
          alert(`Network changed to ${newChainId === 56 ? 'BSC Mainnet' : 'BSC Testnet'}. Please reload the page.`);
          window.location.reload();
          return;
        }
      }

      // Reload to apply new network configuration
      window.location.reload();
    } catch (error) {
      console.error('Error changing network:', error);
      setShowNetworkSelector(false);
    }
  };

  return (
    <HeaderContainer>
      <Link to="/" style={{ textDecoration: 'none' }}>
        <Logo
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <LogoIcon src={logo} alt="Nexus Lottery" />
          <span>Nexus Lottery</span>
        </Logo>
      </Link>

      <NavContainer>
        <MobileMenuButton
          onClick={() => setShowMobileMenu(!showMobileMenu)}
          whileTap={{ scale: 0.9 }}
        >
          {showMobileMenu ? '✕' : '☰'}
        </MobileMenuButton>

        <NavLinks>
          <NavLink to="/" $active={location.pathname === '/'}>
            Home
          </NavLink>
          <NavLink to="/how-to-play" $active={location.pathname === '/how-to-play'}>
            How to Play
          </NavLink>
          <NavLink to="/winners" $active={location.pathname === '/winners'}>
            Winners
          </NavLink>
          <NavLink to="/faq" $active={location.pathname === '/faq'}>
            FAQ
          </NavLink>
        </NavLinks>

        <ThemeToggle onClick={toggleTheme} whileTap={{ scale: 0.9 }}>
          {currentTheme === 'dark' ? '☀️' : '🌙'}
        </ThemeToggle>

        {/* Network selector - ONLY visible in development */}
        {isDevelopment() && (
          <NetworkSelector data-network-selector>
            <NetworkSelectButton
              onClick={() => setShowNetworkSelector(!showNetworkSelector)}
              title="Development: BSC Testnet (locked)"
            >
              <NetworkDot $isCorrectNetwork={active ? networkInfo.isCorrectNetwork : true} />
              {windowWidth >= 480 && <span>{networkInfo.targetNetwork}</span>}
              {/* No dropdown arrow in dev since network is locked */}
            </NetworkSelectButton>
          </NetworkSelector>
        )}

        {/* Production: Fixed network badge (no selector) */}
        {isProduction() && (
          <NetworkBadge
            $isCorrectNetwork={true}
            style={{ cursor: 'default' }}
            title="Production: BSC Mainnet (Chain ID: 56)"
          >
            <NetworkDot $isCorrectNetwork={true} />
            {windowWidth >= 480 && <span>BSC Mainnet</span>}
          </NetworkBadge>
        )}

        {active && account ? (
          <>
            {!networkInfo.isCorrectNetwork && (
              <NetworkBadge
                $isCorrectNetwork={false}
                onClick={handleSwitchNetwork}
                title="Click to switch to the correct network"
              >
                <NetworkDot $isCorrectNetwork={false} />
                {windowWidth >= 480 && (
                  <span style={{ textDecoration: 'underline' }}>
                    Switch Network
                  </span>
                )}
              </NetworkBadge>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                  background: '#f59e0b15',
                  color: '#d97706',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: windowWidth < 480 ? '0.7rem' : '0.75rem',
                  fontWeight: '600',
                  border: '1px solid #d9770630',
                  maxWidth: windowWidth < 480 ? '120px' : 'none',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
                title={error}
              >
                ⚠️ {windowWidth < 480 ? 'Error' : error}
              </motion.div>
            )}

            <AccountInfo title={account}>
              <span>👤</span>
              <AccountAddress>{formatAddress(account, windowWidth < 480 ? 3 : 4)}</AccountAddress>
            </AccountInfo>

            <Button
              variant="outline"
              size="small"
              onClick={handleDisconnect}
              disabled={isDisconnecting}
              style={{
                fontSize: windowWidth < 480 ? '0.75rem' : undefined,
                padding: windowWidth < 480 ? '6px 10px' : undefined
              }}
            >
              {isDisconnecting ? (windowWidth < 480 ? "..." : "Disconnecting...") : (windowWidth < 480 ? "DC" : "Disconnect")}
            </Button>
          </>
        ) : (
          <Button
            onClick={handleConnectWallet}
            disabled={loading}
            style={{
              fontSize: windowWidth < 480 ? '0.8rem' : undefined,
              padding: windowWidth < 480 ? '8px 12px' : undefined
            }}
          >
            {loading ? (windowWidth < 480 ? "..." : "Connecting...") : (windowWidth < 480 ? "Connect" : "Connect Wallet")}
          </Button>
        )}
      </NavContainer>

      <AnimatePresence>
        {showMobileMenu && (
          <MobileMenu
            isOpen={showMobileMenu}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <MobileNavLink
              to="/"
              $active={location.pathname === '/'}
              onClick={() => setShowMobileMenu(false)}
            >
              Home
            </MobileNavLink>
            <MobileNavLink
              to="/how-to-play"
              $active={location.pathname === '/how-to-play'}
              onClick={() => setShowMobileMenu(false)}
            >
              How to Play
            </MobileNavLink>
            <MobileNavLink
              to="/winners"
              $active={location.pathname === '/winners'}
              onClick={() => setShowMobileMenu(false)}
            >
              Winners
            </MobileNavLink>
            <MobileNavLink
              to="/faq"
              $active={location.pathname === '/faq'}
              onClick={() => setShowMobileMenu(false)}
            >
              FAQ
            </MobileNavLink>

            {/* Network selector in mobile menu - ONLY in development */}
            {isDevelopment() && (
              <div style={{
                padding: '12px',
                borderTop: `1px solid ${currentTheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                marginTop: '8px'
              }}>
                <div style={{
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  marginBottom: '8px',
                  color: currentTheme === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.9)'
                }}>
                  Network (Development)
                </div>
                <div style={{
                  fontSize: '0.8rem',
                  color: active ? (networkInfo.isCorrectNetwork ? '#0FF000' : '#ff0000') : '#0FF000',
                  marginBottom: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <NetworkDot $isCorrectNetwork={active ? networkInfo.isCorrectNetwork : true} />
                  BSC Testnet (locked)
                </div>
                <div style={{
                  fontSize: '0.75rem',
                  color: currentTheme === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)',
                  fontStyle: 'italic'
                }}>
                  Development mode uses testnet only
                </div>
              </div>
            )}

            {/* Production: Fixed network info in mobile menu */}
            {isProduction() && (
              <div style={{
                padding: '12px',
                borderTop: `1px solid ${currentTheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                marginTop: '8px'
              }}>
                <div style={{
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  marginBottom: '8px',
                  color: currentTheme === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.9)'
                }}>
                  Network
                </div>
                <div style={{
                  fontSize: '0.8rem',
                  color: '#0FF000',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <NetworkDot $isCorrectNetwork={true} />
                  BSC Mainnet (Chain ID: 56)
                </div>
              </div>
            )}

            {active && account && (
              <>
                <div style={{
                  padding: '12px',
                  borderTop: `1px solid ${currentTheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                  marginTop: '8px'
                }}>
                  {!networkInfo.isCorrectNetwork && (
                    <Button
                      variant="primary"
                      size="small"
                      onClick={() => {
                        handleSwitchNetwork();
                        setShowMobileMenu(false);
                      }}
                      style={{ width: '100%', marginBottom: '12px' }}
                    >
                      Switch Network in Wallet
                    </Button>
                  )}
                  <div style={{
                    fontSize: '0.8rem',
                    color: currentTheme === 'dark' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)',
                    marginBottom: '8px',
                    wordBreak: 'break-all'
                  }}>
                    {formatAddress(account, 6)}
                  </div>
                  <Button
                    variant="outline"
                    size="small"
                    onClick={() => {
                      handleDisconnect();
                      setShowMobileMenu(false);
                    }}
                    disabled={isDisconnecting}
                    style={{ width: '100%' }}
                  >
                    {isDisconnecting ? "Disconnecting..." : "Disconnect"}
                  </Button>
                </div>
              </>
            )}

            {!active && (
              <Button
                variant="primary"
                onClick={() => {
                  handleConnectWallet();
                  setShowMobileMenu(false);
                }}
                disabled={loading}
                style={{ width: '100%', marginTop: '8px' }}
              >
                {loading ? "Connecting..." : "Connect Wallet"}
              </Button>
            )}
          </MobileMenu>
        )}

        {showWalletModal && (
          <WalletConnectionModal
            isOpen={showWalletModal}
            onClose={() => setShowWalletModal(false)}
            onConnect={handleWalletConnect}
            isConnecting={isConnecting}
          />
        )}
      </AnimatePresence>
    </HeaderContainer>
  );
};

export default Header;