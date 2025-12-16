import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { config, isTestnet, getCurrentNetwork } from '../config/environment';
import { useWeb3 } from '../hooks';
import { contractValidator } from '../utils/contractValidator';
import { Contract } from 'ethers';

const DevHelperContainer = styled.div<{ $isExpanded: boolean }>`
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: ${({ theme }) => theme.mode === 'dark' ? '#1a1a1a' : '#f8f9fa'};
  border: 2px solid ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ $isExpanded }) => ($isExpanded ? '16px' : '12px')};
  box-shadow: ${({ theme }) => theme.shadows.xl};
  z-index: 9999;
  max-width: ${({ $isExpanded }) => ($isExpanded ? '400px' : '180px')};
  transition: all 0.3s ease;
  font-size: 0.85rem;

  @media (max-width: 768px) {
    bottom: 10px;
    right: 10px;
    max-width: ${({ $isExpanded }) => ($isExpanded ? '320px' : '150px')};
    font-size: 0.75rem;
  }
`;

const DevHelperHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  cursor: pointer;
  user-select: none;
`;

const DevHelperTitle = styled.div`
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primary};
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ToggleButton = styled.button`
  background: none;
  border: none;
  color: ${({ theme }) => theme.colors.primary};
  cursor: pointer;
  font-size: 1.2rem;
  padding: 4px 8px;
  border-radius: 4px;
  transition: background 0.2s;

  &:hover {
    background: ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};
  }
`;

const InfoSection = styled.div`
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid ${({ theme }) =>
    theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
  };

  &:last-child {
    margin-bottom: 0;
    padding-bottom: 0;
    border-bottom: none;
  }
`;

const InfoLabel = styled.div`
  font-weight: 600;
  margin-bottom: 4px;
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const InfoValue = styled.div`
  color: ${({ theme }) => theme.colors.text};
  word-break: break-all;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 0.8rem;
`;

const Badge = styled.span<{ $type?: 'success' | 'warning' | 'error' }>`
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: 700;
  background: ${({ $type }) => {
    switch ($type) {
      case 'success': return '#10b981';
      case 'warning': return '#f59e0b';
      case 'error': return '#ef4444';
      default: return '#6366f1';
    }
  }};
  color: white;
  margin-left: 8px;
`;

const LinkButton = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: ${({ theme }) => theme.colors.primary};
  text-decoration: none;
  font-size: 0.8rem;
  margin-top: 8px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    background: ${({ theme }) => theme.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'};
    transform: translateX(2px);
  }
`;

const FaucetLinks = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
`;

const CopyButton = styled.button`
  background: ${({ theme }) => theme.colors.primary};
  color: white;
  border: none;
  padding: 4px 12px;
  border-radius: 6px;
  font-size: 0.75rem;
  cursor: pointer;
  margin-top: 4px;
  transition: all 0.2s;

  &:hover {
    opacity: 0.9;
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }
`;

const WarningBox = styled.div`
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.5);
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
  font-size: 0.8rem;
  line-height: 1.5;
`;

const WarningTitle = styled.div`
  font-weight: 700;
  color: #f59e0b;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  gap: 6px;
`;

const DevHelper: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [contractsStatus, setContractsStatus] = useState<{
    lottery: boolean | null;
    usdt: boolean | null;
  }>({ lottery: null, usdt: null });
  const [lotteryUsdtAddress, setLotteryUsdtAddress] = useState<string | null>(null);
  const [userHasCorrectToken, setUserHasCorrectToken] = useState<boolean | null>(null);
  const { account, isWalletConnected, networkInfo } = useWeb3();
  const network = getCurrentNetwork();

  // 🔒 SECURITY: Double verification to prevent exposure in production
  // Check 1: Must not be production environment
  if (typeof process !== 'undefined' && process.env?.REACT_APP_ENVIRONMENT === 'production') {
    return null;
  }

  // Check 2: Must be testnet
  if (!isTestnet()) {
    return null;
  }

  // Validar contratos cuando el componente se monta o cambia la red
  useEffect(() => {
    const validateContracts = async () => {
      // Intentar validar incluso sin wallet conectado (para diagnóstico)
      try {
        // Verificar conexión RPC primero
        const rpcUrl = config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet;
        try {
          const { JsonRpcProvider } = await import('ethers');
          const testProvider = new JsonRpcProvider(rpcUrl);
          const blockNumber = await Promise.race([
            testProvider.getBlockNumber(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('RPC timeout')), 5000))
          ]);
          console.log('✅ RPC Connection OK:', { rpcUrl, latestBlock: blockNumber });
        } catch (rpcError: any) {
          console.error('❌ RPC Connection Failed:', {
            rpcUrl,
            error: rpcError.message || rpcError,
            suggestion: 'Check your internet connection or try a different RPC endpoint'
          });
        }

        const validation = await contractValidator.validateAllContracts();
        setContractsStatus({
          lottery: validation.lottery,
          usdt: validation.usdt,
        });

        // Log detallado para diagnóstico
        console.log('🔍 Contract Validation:', {
          lottery: {
            address: config.contracts.lottery,
            isValid: validation.lottery,
            bscscanUrl: `https://testnet.bscscan.com/address/${config.contracts.lottery}`
          },
          usdt: {
            address: config.contracts.usdt,
            isValid: validation.usdt,
            bscscanUrl: `https://testnet.bscscan.com/address/${config.contracts.usdt}`
          },
          network: {
            chainId: config.chainId,
            name: network.name,
            rpcUrl: config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet
          },
          note: validation.lottery === false || validation.usdt === false
            ? '⚠️ Contracts not found. Verify they exist at the addresses above on BSCScan Testnet.'
            : '✅ All contracts validated successfully'
        });
      } catch (error) {
        console.error('❌ Error validating contracts:', error);
        setContractsStatus({ lottery: false, usdt: false });
      }
    };

    // Validar inmediatamente y luego cada 30 segundos
    validateContracts();
    const interval = setInterval(validateContracts, 30000);
    return () => clearInterval(interval);
  }, [isWalletConnected, networkInfo.isCorrectNetwork, network.name]);

  // Verificar qué token USDT está configurado en el contrato de lotería
  useEffect(() => {
    const checkLotteryUsdtToken = async () => {
      if (!account || !isWalletConnected || !networkInfo.isCorrectNetwork) {
        setLotteryUsdtAddress(null);
        setUserHasCorrectToken(null);
        return;
      }

      try {
        // Usar un provider simple para evitar problemas con FallbackProvider
        const { JsonRpcProvider } = await import('ethers');
        const { getCurrentNetwork } = await import('../config/environment');
        const network = getCurrentNetwork();
        const rpcUrl = config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet;

        // Crear provider simple sin fallback para evitar problemas de cambio de red
        const simpleProvider = new JsonRpcProvider(rpcUrl, {
          chainId: config.chainId,
          name: network.name
        });

        // Cargar ABI del contrato de lotería
        const lotteryABI = [
          {
            inputs: [],
            name: 'usdtToken',
            outputs: [{ internalType: 'address', name: '', type: 'address' }],
            stateMutability: 'view',
            type: 'function'
          }
        ];

        const lottery = new Contract(config.contracts.lottery, lotteryABI, simpleProvider);

        // Leer la dirección del token USDT configurado en el contrato
        const usdtTokenAddress = await lottery.usdtToken();
        setLotteryUsdtAddress(usdtTokenAddress);

        // Verificar si el usuario tiene balance en el token correcto
        const tokenABI = [
          {
            inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
            name: 'balanceOf',
            outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
            stateMutability: 'view',
            type: 'function'
          }
        ];

        const correctTokenContract = new Contract(usdtTokenAddress, tokenABI, simpleProvider);
        const balance = await correctTokenContract.balanceOf(account);
        const hasBalance = balance > 0n;

        // Verificar si el token configurado coincide con el esperado
        const isCorrectToken = usdtTokenAddress.toLowerCase() === config.contracts.usdt.toLowerCase();
        setUserHasCorrectToken(isCorrectToken && hasBalance);

        if (!isCorrectToken || !hasBalance) {
          console.warn('⚠️ Token USDT incorrecto o sin balance:', {
            tokenConfiguradoEnContrato: usdtTokenAddress,
            tokenEsperado: config.contracts.usdt,
            tieneBalance: hasBalance
          });
        } else {
          console.log('✅ Token USDT correcto y con balance');
        }
      } catch (error: any) {
        // Si es error de cambio de red, solo loguear como warning
        if (error?.code === 'NETWORK_ERROR' || error?.message?.includes('network changed')) {
          console.warn('⚠️ Error de red al verificar token (puede ignorarse):', error.message);
        } else {
          console.error('Error verificando token USDT del contrato:', error);
        }
      }
    };

    checkLotteryUsdtToken();
  }, [account, isWalletConnected, networkInfo.isCorrectNetwork]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('📋 Copied to clipboard');
  };

  const truncateAddress = (address: string) => {
    if (!address || address.trim() === '') return 'Not configured';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getContractStatus = (isValid: boolean | null, address: string) => {
    if (!address || address.trim() === '') {
      return { text: 'Not configured', badge: 'error' as const };
    }
    if (isValid === null) {
      return { text: 'Checking...', badge: 'warning' as const };
    }
    if (isValid) {
      return { text: 'Connected', badge: 'success' as const };
    }
    return { text: 'Not connected', badge: 'error' as const };
  };

  return (
    <DevHelperContainer $isExpanded={isExpanded}>
      <DevHelperHeader onClick={() => setIsExpanded(!isExpanded)}>
        <DevHelperTitle>
          🧪 Dev Mode
          <Badge $type="warning">TESTNET</Badge>
        </DevHelperTitle>
        <ToggleButton onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }}>
          {isExpanded ? '−' : '+'}
        </ToggleButton>
      </DevHelperHeader>

      {isExpanded && (
        <>
          {lotteryUsdtAddress && lotteryUsdtAddress.toLowerCase() !== config.contracts.usdt.toLowerCase() && userHasCorrectToken === false && (
            <WarningBox>
              <WarningTitle>
                ⚠️ Token USDT Incorrecto
              </WarningTitle>
              <div style={{ marginBottom: '8px' }}>
                El contrato de lotería usa el token USDT:
                <br />
                <strong style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                  {lotteryUsdtAddress}
                </strong>
              </div>
              <div style={{ marginBottom: '8px' }}>
                Pero tienes tokens del token:
                <br />
                <strong style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                  {config.contracts.usdt}
                </strong>
              </div>
              <div style={{ fontSize: '0.75rem', marginTop: '8px' }}>
                <strong>Soluciones:</strong>
                <br />
                1. Obtén tokens del token correcto desde un faucet o intercambio
                <br />
                2. O agrega el token correcto a MetaMask usando el botón abajo
              </div>
              <CopyButton
                onClick={() => handleCopy(lotteryUsdtAddress)}
                style={{ marginTop: '8px', width: '100%' }}
              >
                📋 Copiar dirección del token correcto
              </CopyButton>
            </WarningBox>
          )}
          <InfoSection>
            <InfoLabel>Current Network</InfoLabel>
            <InfoValue>
              {network.name}
              {networkInfo.isCorrectNetwork ? (
                <Badge $type="success">✓</Badge>
              ) : (
                <Badge $type="error">✗</Badge>
              )}
            </InfoValue>
            <InfoValue style={{ fontSize: '0.7rem', marginTop: '4px' }}>
              Chain ID: {config.chainId}
            </InfoValue>
          </InfoSection>

          <InfoSection>
            <InfoLabel>Wallet</InfoLabel>
            <InfoValue>{truncateAddress(account || '')}</InfoValue>
            {account && (
              <CopyButton onClick={() => handleCopy(account)}>
                📋 Copy Address
              </CopyButton>
            )}
          </InfoSection>

          <InfoSection>
            <InfoLabel>Contracts</InfoLabel>
            <InfoValue style={{ marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>Lottery: {truncateAddress(config.contracts.lottery)}</span>
              <Badge $type={getContractStatus(contractsStatus.lottery, config.contracts.lottery).badge}>
                {getContractStatus(contractsStatus.lottery, config.contracts.lottery).text}
              </Badge>
            </InfoValue>
            <InfoValue style={{ marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>USDT: {truncateAddress(config.contracts.usdt)}</span>
              <Badge $type={getContractStatus(contractsStatus.usdt, config.contracts.usdt).badge}>
                {getContractStatus(contractsStatus.usdt, config.contracts.usdt).text}
              </Badge>
            </InfoValue>
            <InfoValue style={{ fontSize: '0.7rem', marginTop: '8px', color: '#888' }}>
              RPC: {config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet}
            </InfoValue>
            {config.contracts.usdt && (
              <CopyButton onClick={() => handleCopy(config.contracts.usdt)}>
                📋 Copy USDT Address
              </CopyButton>
            )}
            {config.contracts.lottery && (
              <CopyButton onClick={() => handleCopy(config.contracts.lottery)} style={{ marginTop: '4px' }}>
                📋 Copy Lottery Address
              </CopyButton>
            )}
          </InfoSection>

          <InfoSection>
            <InfoLabel>� Faucets</InfoLabel>
            <FaucetLinks>
              <LinkButton
                href="https://testnet.bnbchain.org/faucet-smart"
                target="_blank"
                rel="noopener noreferrer"
              >
                💰 Get tBNB →
              </LinkButton>
              <LinkButton
                href={`https://testnet.bscscan.com/address/${config.contracts.lottery}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                🔍 View Contract →
              </LinkButton>
              {account && (
                <LinkButton
                  href={`https://testnet.bscscan.com/address/${account}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  📊 View Transactions →
                </LinkButton>
              )}
            </FaucetLinks>
          </InfoSection>

          <InfoSection>
            <InfoLabel>⚙️ Settings</InfoLabel>
            <InfoValue style={{ fontSize: '0.75rem' }}>
              Ticket price: {config.app.ticketPrice} USDT
            </InfoValue>
            <InfoValue style={{ fontSize: '0.75rem' }}>
              Max tickets: {config.app.maxTicketsPerPurchase}
            </InfoValue>
          </InfoSection>
        </>
      )}
    </DevHelperContainer>
  );
};

export default DevHelper;

