/**
 * Contract Validator Utility
 * Valida la integridad y existencia de contratos
 */

import { Contract } from 'ethers';
import { config } from '../config/environment';
import { getProvider, getBrowserProvider } from './ethers';
import logger from './logger';

export interface ContractValidation {
  lottery: boolean;
  usdt: boolean;
  randomNumberGenerator?: boolean;
}

class ContractValidator {
  private validationCache: Map<string, { isValid: boolean; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 300000; // 5 minutos

  /**
   * Verifica si una dirección tiene código (es un contrato)
   */
  async isContract(address: string): Promise<boolean> {
    try {
      // Usar un provider simple y directo para la verificación (más confiable)
      const { JsonRpcProvider } = await import('ethers');
      const { getCurrentNetwork } = await import('../config/environment');
      const network = getCurrentNetwork();
      const rpcUrl = config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet;

      // Crear provider simple sin fallback para evitar problemas
      const simpleProvider = new JsonRpcProvider(rpcUrl, {
        chainId: config.chainId,
        name: network.name
      });

      // Timeout para evitar esperas infinitas
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Contract check timeout')), 15000)
      );

      const codePromise = simpleProvider.getCode(address);
      const code = await Promise.race([codePromise, timeoutPromise]);

      // Si el código es '0x' o '0x0', no es un contrato
      const isContract = code !== '0x' && code !== '0x0' && code.length > 2;

      // Log detallado para diagnóstico
      const logData = {
        address,
        isContract,
        codeLength: code.length,
        codeValue: code,
        rpcUrl: config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet,
        chainId: config.chainId
      };

      if (!isContract) {
        logger.warn('Contract not found at address', logData);
        console.warn('⚠️ Contract Validation Failed:', {
          address,
          code: code,
          reason: code === '0x' || code === '0x0' ? 'No code at address (contract not deployed or wrong address)' : 'Invalid code format',
          rpcUrl: logData.rpcUrl,
          chainId: logData.chainId
        });
      } else {
        logger.info('Contract found at address', logData);
      }

      return isContract;
    } catch (error: any) {
      // Si el error es de cambio de red, no loguear como error crítico
      if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed') || error?.message?.includes('network changed')) {
        logger.warn('Network changed during contract check - skipping', {
          address,
          expectedChainId: config.chainId,
          error: error.shortMessage || error.message
        });
        return false;
      }

      logger.error('Failed to check if address is contract', {
        address,
        error: error.message || error,
        errorType: error.name,
        rpcUrl: config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet
      });

      // Si es timeout, loguear información adicional
      if (error.message?.includes('timeout')) {
        logger.warn('Contract check timeout - RPC may be slow or unresponsive', {
          address,
          rpcUrl: config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet
        });
      }

      return false;
    }
  }

  /**
   * Valida un contrato específico con caché
   */
  async validateContract(address: string, name: string): Promise<boolean> {
    const cacheKey = `${name}:${address}`;
    const cached = this.validationCache.get(cacheKey);

    // Usar caché si está disponible y no ha expirado
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      logger.debug('Using cached validation', { name, isValid: cached.isValid });
      return cached.isValid;
    }

    try {
      const isValid = await this.isContract(address);

      // Guardar en caché
      this.validationCache.set(cacheKey, {
        isValid,
        timestamp: Date.now()
      });

      if (!isValid) {
        logger.warn('Contract validation failed', { name, address });
      } else {
        logger.info('Contract validated successfully', { name, address });
      }

      return isValid;
    } catch (error) {
      logger.error('Contract validation error', { name, address, error });
      return false;
    }
  }

  /**
   * Valida todos los contratos principales
   */
  async validateAllContracts(): Promise<ContractValidation> {
    // Intentar verificar la red si hay wallet conectada, pero no bloquear si no lo está
    if (typeof window !== 'undefined' && window.ethereum) {
      try {
        const provider = await getBrowserProvider();
        if (provider) {
          const network = await provider.getNetwork();
          const currentChainId = Number(network.chainId);

          if (currentChainId !== config.chainId) {
            logger.warn('Network mismatch detected', {
              expectedChainId: config.chainId,
              currentChainId,
              network: config.network
            });
            // No retornar false aquí, continuar con validación usando RPC provider
          }
        }
      } catch (networkCheckError) {
        logger.debug('Could not verify network via browser provider, using RPC provider', networkCheckError);
      }
    }

    // Verificar que las direcciones no estén vacías antes de validar
    if (!config.contracts.lottery || config.contracts.lottery.trim() === '') {
      logger.error('Lottery contract address is empty', {
        chainId: config.chainId,
        network: config.network
      });
      return {
        lottery: false,
        usdt: false,
      };
    }

    if (!config.contracts.usdt || config.contracts.usdt.trim() === '') {
      logger.error('USDT contract address is empty', {
        chainId: config.chainId,
        network: config.network
      });
      return {
        lottery: false,
        usdt: false,
      };
    }

    logger.info('Validating all contracts...', {
      lotteryAddress: config.contracts.lottery,
      usdtAddress: config.contracts.usdt,
      chainId: config.chainId,
      network: config.network
    });

    try {
      const [lotteryValid, usdtValid] = await Promise.all([
        this.validateContract(config.contracts.lottery, 'Lottery'),
        this.validateContract(config.contracts.usdt, 'USDT'),
      ]);

      const result: ContractValidation = {
        lottery: lotteryValid,
        usdt: usdtValid,
      };

      if (!lotteryValid || !usdtValid) {
        logger.warn('Some contracts failed validation', {
          result,
          lotteryAddress: config.contracts.lottery,
          usdtAddress: config.contracts.usdt
        });
      } else {
        logger.info('All contracts validated successfully', result);
      }

      return result;
    } catch (error) {
      logger.error('Error during contract validation', { error });
      // Retornar false para ambos en caso de error crítico
      return {
        lottery: false,
        usdt: false,
      };
    }
  }

  /**
   * Verifica la versión del contrato (si está disponible)
   */
  async checkContractVersion(contractAddress: string, abi: any[]): Promise<string | null> {
    try {
      const provider = getProvider();
      const contract = new Contract(contractAddress, abi, provider);

      // Intentar obtener la versión si el contrato la implementa
      if ('version' in contract) {
        const version = await (contract as any).version();
        logger.info('Contract version', { address: contractAddress, version });
        return version;
      }

      return null;
    } catch (error) {
      logger.debug('Contract does not implement version()', { address: contractAddress });
      return null;
    }
  }

  /**
   * Limpia el caché de validación
   */
  clearCache(): void {
    this.validationCache.clear();
    logger.debug('Contract validation cache cleared');
  }

  /**
   * Obtiene estadísticas del caché
   */
  getCacheStats(): { size: number; entries: string[] } {
    return {
      size: this.validationCache.size,
      entries: Array.from(this.validationCache.keys()),
    };
  }
}

// Exportar instancia singleton
export const contractValidator = new ContractValidator();

export default contractValidator;

