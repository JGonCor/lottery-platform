import { JsonRpcProvider, Network } from 'ethers';

const MAINNET_CHAIN_ID = 56;
const TESTNET_CHAIN_ID = 97;

export function normalizePrivateKey(privateKey) {
  if (!privateKey) return privateKey;
  const pk = privateKey.trim();
  if (pk.startsWith('0x')) return pk;
  // Support env keys without 0x prefix
  return `0x${pk}`;
}

export function getExpectedChainId() {
  const rawChainId = process.env.REACT_APP_CHAIN_ID || process.env.CHAIN_ID;
  const rawNetwork = (process.env.REACT_APP_NETWORK || process.env.NETWORK || 'testnet').toLowerCase();

  let chainId;
  if (rawChainId && rawChainId.toString().trim() !== '') {
    chainId = Number(rawChainId);
  } else {
    chainId = rawNetwork === 'mainnet' ? MAINNET_CHAIN_ID : TESTNET_CHAIN_ID;
  }

  if (![MAINNET_CHAIN_ID, TESTNET_CHAIN_ID].includes(chainId)) {
    throw new Error(`CHAIN_ID inválido: ${chainId}. Valores permitidos: 56 (mainnet) o 97 (testnet).`);
  }

  return chainId;
}

export function getNetworkConfig() {
  const chainId = getExpectedChainId();
  const isMainnet = chainId === MAINNET_CHAIN_ID;
  const network = isMainnet ? 'mainnet' : 'testnet';

  const rpcUrl = isMainnet
    ? (process.env.BSC_MAINNET_RPC || process.env.REACT_APP_BSC_MAINNET_RPC || 'https://bsc-dataseed.binance.org/')
    : (process.env.BSC_TESTNET_RPC || process.env.REACT_APP_BSC_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545/');

  const explorerUrl = isMainnet ? 'https://bscscan.com' : 'https://testnet.bscscan.com';

  return { chainId, network, isMainnet, rpcUrl, explorerUrl };
}

export async function assertChainId(provider, expectedChainId) {
  const net = await provider.getNetwork();
  const actualChainId = Number(net.chainId);
  if (actualChainId !== expectedChainId) {
    throw new Error(
      `Network mismatch: provider está en chainId=${actualChainId} pero se esperaba chainId=${expectedChainId}.`
    );
  }
}

export async function assertDeployed(provider, address, label = 'Contrato') {
  if (!address || typeof address !== 'string') {
    throw new Error(`${label}: address inválida`);
  }
  const code = await provider.getCode(address);
  if (!code || code === '0x') {
    throw new Error(`${label}: no hay bytecode en ${address} (¿dirección incorrecta o red equivocada?)`);
  }
}

export function getRequiredEnv(varNames, label) {
  for (const name of varNames) {
    const value = process.env[name];
    if (value && value.toString().trim() !== '') return value.toString().trim();
  }
  throw new Error(`Falta ${label}. Define una de estas variables: ${varNames.join(', ')}`);
}

export function getPrivateKeyForRole(role, { optional = false } = {}) {
  const roleToEnv = {
    owner: ['OWNER_PRIVATE_KEY', 'PRIVATE_KEY'],
    operator: ['OPERATOR_PRIVATE_KEY', 'PRIVATE_KEY'],
    buyer: ['BUYER_PRIVATE_KEY', 'PRIVATE_KEY'],
    deployer: ['DEPLOYER_PRIVATE_KEY', 'PRIVATE_KEY'],
  };

  const candidates = roleToEnv[role] || ['PRIVATE_KEY'];
  for (const name of candidates) {
    const pk = process.env[name];
    if (pk && pk.toString().trim() !== '') return normalizePrivateKey(pk.toString());
  }

  if (optional) return null;
  throw new Error(`Falta private key para rol "${role}". Define ${candidates.join(' o ')} en tu .env`);
}

export function txUrl(explorerUrl, txHash) {
  return `${explorerUrl}/tx/${txHash}`;
}

export function addressUrl(explorerUrl, address) {
  return `${explorerUrl}/address/${address}`;
}

export function makeProvider() {
  const net = getNetworkConfig();
  // FORCE static network to avoid 'BUFFER_OVERRUN' on auto-detection
  // Using Network.from ensures it has the .matches method
  const staticNetwork = Network.from({
    name: net.network,
    chainId: net.chainId
  });

  return {
    net,
    provider: new JsonRpcProvider(net.rpcUrl, staticNetwork, { staticNetwork: staticNetwork }),
  };
}


