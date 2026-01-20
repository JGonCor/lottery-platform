/**
 * MetaMask SDK - Universal Provider Bootstrap
 *
 * Objetivo:
 * - Detectar si la extensión de MetaMask está presente y usarla por defecto.
 * - Si la extensión NO está presente (ya sea en desktop o móvil), inicializar 
 *   el MetaMask SDK para permitir la conexión vía código QR (en desktop) o Deep Link (en móvil).
 * - Exponer el provider del SDK en window.ethereum para mantener compatibilidad.
 */

import { MetaMaskSDK } from '@metamask/sdk';
import { config } from '../config/environment';
import logger from './logger';
import { isMobile } from './mobileWallet';

export type Eip1193Provider = {
  request: (args: { method: string; params?: any[] | object }) => Promise<any>;
  on?: (event: string, handler: (...args: any[]) => void) => void;
  removeListener?: (event: string, handler: (...args: any[]) => void) => void;
  isMetaMask?: boolean;
};

// Singleton para evitar múltiples inicializaciones del SDK
let sdkInstance: MetaMaskSDK | null = null;
let sdkInitializing: Promise<Eip1193Provider | null> | null = null;

/**
 * Verifica si el provider existente es la extensión de MetaMask
 */
const isMetaMaskExtension = (provider: Eip1193Provider | undefined): boolean => {
  if (!provider) return false;

  // Verificar que es MetaMask y que tiene el método request
  if (provider.isMetaMask && typeof provider.request === 'function') {
    // Verificar que no es el SDK (el SDK también tiene isMetaMask = true)
    // La extensión nativa no tiene la propiedad _sdk
    const anyProvider = provider as any;
    if (!anyProvider._sdk && !anyProvider.isMetaMaskSDK) {
      return true;
    }
  }

  return false;
};

/**
 * Verifica si existe otro wallet inyectado (Trust Wallet, Coinbase, etc.)
 */
const isOtherWalletProvider = (provider: Eip1193Provider | undefined): boolean => {
  if (!provider) return false;

  const anyProvider = provider as any;

  // Detectar otros wallets comunes
  return (
    anyProvider.isTrust ||
    anyProvider.isTrustWallet ||
    anyProvider.isCoinbaseWallet ||
    anyProvider.isBraveWallet ||
    anyProvider.isTokenPocket ||
    anyProvider.isBinance ||
    anyProvider.isBinanceWallet
  );
};

/**
 * Inicializa el MetaMask SDK y activa la conexión (función interna)
 * Esto mostrará el modal con el código QR para conectar
 */
const initializeSDK = async (): Promise<Eip1193Provider | null> => {
  try {
    logger.info('Inicializando MetaMask SDK...', {
      platform: isMobile() ? 'mobile' : 'desktop'
    });

    sdkInstance = new MetaMaskSDK({
      dappMetadata: {
        name: config.app.name || 'Nexus Lottery',
        url: window.location.origin,
      },
      // No mostrar modal de instalación automáticamente al cargar la página
      checkInstallationImmediately: false,
      // Persistir la sesión cuando sea posible
      storage: { enabled: true },
      // Configuración para mejor UX en desktop con QR
      preferDesktop: false,
      // Logging para debug
      logging: {
        developerMode: false,
        sdk: false,
      },
    } as any);

    logger.info('MetaMask SDK instanciado, iniciando conexión...');

    // Conectar el SDK - esto mostrará el modal con QR en desktop
    // o abrirá deep link en mobile
    await sdkInstance.connect();

    // Obtener el provider del SDK después de conectar
    const provider = sdkInstance.getProvider() as unknown as Eip1193Provider | undefined;

    if (provider && typeof provider.request === 'function') {
      // Asignar a window.ethereum para compatibilidad
      (window as any).ethereum = provider;

      logger.info('MetaMask SDK Provider configurado correctamente', {
        platform: isMobile() ? 'mobile' : 'desktop',
        providerType: 'SDK'
      });

      return provider;
    }

    logger.warn('MetaMask SDK no devolvió un provider válido');
    return null;
  } catch (error: any) {
    logger.error('Error al inicializar MetaMask SDK', error);
    sdkInstance = null;

    // Manejar cancelación del usuario
    if (error?.code === 4001 || error?.message?.includes('User rejected')) {
      throw new Error('Conexión rechazada por el usuario');
    }

    throw new Error(
      'No se pudo conectar con MetaMask. Por favor, escanea el código QR con la app de MetaMask móvil o instala la extensión.'
    );
  }
};

/**
 * Ensure an EIP-1193 provider exists in window.ethereum.
 *
 * Flujo:
 * 1. Si existe window.ethereum con isMetaMask = true (extensión), lo usa.
 * 2. Si existe otro wallet (Trust, Coinbase, etc.), lo respeta y no sobrescribe.
 * 3. Si no hay provider o no es MetaMask, inicializa el SDK para QR/Deep Link.
 */
export const ensureEthereumProvider = async (): Promise<Eip1193Provider | null> => {
  if (typeof window === 'undefined') return null;

  const existing = (window as any).ethereum as Eip1193Provider | undefined;

  // Caso 1: Ya existe la extensión de MetaMask - usarla directamente
  // PRIORIDAD MÁXIMA: Si existe window.ethereum, lo devolvemos inmediatamente.
  // Esto evita cargar el SDK si ya tenemos lo que necesitamos.
  if (isMetaMaskExtension(existing)) {
    logger.info('Usando provider de extensión MetaMask (Injected Provider)');
    return existing ?? null;
  }

  // Caso 2: Existe otro wallet inyectado - no sobrescribir
  if (isOtherWalletProvider(existing)) {
    logger.info('Detectado otro wallet inyectado, usando provider existente', {
      isTrust: (existing as any)?.isTrust || (existing as any)?.isTrustWallet,
      isCoinbase: (existing as any)?.isCoinbaseWallet,
    });
    return existing ?? null;
  }

  // Caso 3: Si ya tenemos una instancia del SDK inicializada, retornar su provider
  if (sdkInstance) {
    const sdkProvider = sdkInstance.getProvider() as unknown as Eip1193Provider | undefined;
    if (sdkProvider && typeof sdkProvider.request === 'function') {
      logger.info('Usando provider del SDK existente');
      return sdkProvider;
    }
  }

  // Caso 4: Evitar múltiples inicializaciones simultáneas
  if (sdkInitializing) {
    logger.info('SDK ya está siendo inicializado, esperando...');
    return sdkInitializing;
  }

  // Caso 5: No hay extensión MetaMask - inicializar SDK para QR/Deep Link
  // OPTIMIZACIÓN: Solo inicializar SDK si estamos en móvil o si el usuario explícitamente quiere conectar
  logger.info('No se detectó extensión MetaMask, inicializando SDK para conexión vía QR/Deep Link');

  sdkInitializing = initializeSDK().finally(() => {
    sdkInitializing = null;
  });

  return sdkInitializing;
};

/**
 * Obtiene la instancia del MetaMask SDK (si existe)
 */
export const getMetaMaskSdk = (): MetaMaskSDK | null => sdkInstance;

/**
 * Verifica si el provider actual es del SDK o de la extensión
 */
export const isUsingSDKProvider = (): boolean => {
  if (!sdkInstance) return false;
  const currentProvider = (window as any).ethereum;
  const sdkProvider = sdkInstance.getProvider();
  return currentProvider === sdkProvider;
};

/**
 * Resetea el SDK (útil para debugging o reconexión)
 */
export const resetMetaMaskSdk = (): void => {
  if (sdkInstance) {
    try {
      sdkInstance.terminate();
    } catch (e) {
      logger.warn('Error al terminar SDK', e);
    }
    sdkInstance = null;
  }
  sdkInitializing = null;
  logger.info('MetaMask SDK reseteado');
};
