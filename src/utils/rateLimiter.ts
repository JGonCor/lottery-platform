/**
 * Rate Limiter Utility - ENHANCED VERSION
 * Controla la frecuencia de operaciones sensibles para prevenir abuso
 * 
 * MEJORAS DE SEGURIDAD:
 * 1. Hash criptográfico para verificar integridad de datos
 * 2. Detección de manipulación de localStorage
 * 3. Fingerprinting básico del navegador
 * 4. Múltiples capas de validación
 * 5. Rate limiting en memoria como respaldo
 */

// Generador de hash simple pero efectivo para verificar integridad
const generateHash = (data: string, salt: string): string => {
  let hash = 0;
  const str = data + salt;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  // Agregar más complejidad con operaciones adicionales
  const enhanced = Math.abs(hash).toString(16) + 
    (hash ^ 0xDEADBEEF).toString(16) +
    ((hash >>> 16) ^ (hash & 0xFFFF)).toString(16);
  return enhanced;
};

// Generar fingerprint básico del navegador (no perfecto, pero añade una capa)
const getBrowserFingerprint = (): string => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'server';
  }
  
  try {
    const components = [
      navigator.userAgent || '',
      navigator.language || '',
      screen?.width?.toString() || '',
      screen?.height?.toString() || '',
      new Date().getTimezoneOffset().toString(),
      navigator.hardwareConcurrency?.toString() || '',
    ];
    
    return generateHash(components.join('|'), 'fp_salt_v1');
  } catch {
    return 'unknown';
  }
};

// Salt único por sesión (cambia cada vez que se recarga la página)
const SESSION_SALT = typeof window !== 'undefined' 
  ? `${Date.now()}_${Math.random().toString(36).slice(2)}`
  : 'server_salt';

// Salt fijo para verificación de integridad
const INTEGRITY_SALT = 'nexus_lottery_rl_v2_2024';

interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  blockDurationMs?: number;
}

interface RateLimitEntry {
  attempts: number;
  firstAttempt: number;
  lastAttempt: number;
  blocked?: boolean;
  blockedUntil?: number;
  // Campo de integridad
  _hash?: string;
}

interface SecureStore {
  entries: { [key: string]: RateLimitEntry };
  fingerprint: string;
  createdAt: number;
  version: number;
  _integrity?: string;
}

interface RateLimitStore {
  [key: string]: RateLimitEntry;
}

class RateLimiter {
  private memoryStore: RateLimitStore = {}; // Respaldo en memoria
  private persistedStore: RateLimitStore = {};
  private configs: Map<string, RateLimitConfig> = new Map();
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;
  private readonly STORAGE_KEY = 'nexus_rl_secure_v2';
  private readonly CLEANUP_INTERVAL_MS = 60000;
  private readonly STORE_VERSION = 2;
  
  private fingerprint: string;
  private tamperingDetected: boolean = false;
  private tamperingCount: number = 0;

  constructor() {
    this.fingerprint = getBrowserFingerprint();
    this.setDefaultConfigs();
    this.loadFromStorage();
    this.startCleanup();
  }

  /**
   * Configuraciones por defecto para operaciones comunes
   */
  private setDefaultConfigs(): void {
    // Conexión de wallet: máximo 5 intentos en 60 segundos
    this.configure('wallet_connect', {
      maxAttempts: 5,
      windowMs: 60000,
      blockDurationMs: 120000,
    });

    // Compra de tickets: máximo 10 intentos en 60 segundos
    this.configure('buy_ticket', {
      maxAttempts: 10,
      windowMs: 60000,
      blockDurationMs: 180000,
    });

    // Aprobación de USDT: máximo 3 intentos en 30 segundos
    this.configure('approve_usdt', {
      maxAttempts: 3,
      windowMs: 30000,
      blockDurationMs: 60000,
    });

    // Consultas generales: máximo 30 en 60 segundos
    this.configure('general_query', {
      maxAttempts: 30,
      windowMs: 60000,
    });

    // Transacciones: máximo 5 en 60 segundos
    this.configure('transaction', {
      maxAttempts: 5,
      windowMs: 60000,
      blockDurationMs: 300000,
    });

    // Claim de premios: máximo 10 en 60 segundos
    this.configure('claim_prize', {
      maxAttempts: 10,
      windowMs: 60000,
      blockDurationMs: 120000,
    });
  }

  /**
   * Configura límites para una operación específica
   */
  configure(operation: string, config: RateLimitConfig): void {
    this.configs.set(operation, config);
  }

  /**
   * Obtiene configuración para una operación
   */
  private getConfig(operation: string): RateLimitConfig {
    return this.configs.get(operation) || {
      maxAttempts: 10,
      windowMs: 60000,
    };
  }

  /**
   * Genera clave única para usuario + operación
   */
  private getKey(userId: string, operation: string): string {
    return `${userId}:${operation}`;
  }

  /**
   * Genera hash de integridad para una entrada
   */
  private generateEntryHash(key: string, entry: RateLimitEntry): string {
    const data = `${key}:${entry.attempts}:${entry.firstAttempt}:${entry.lastAttempt}:${entry.blocked}:${entry.blockedUntil}`;
    return generateHash(data, INTEGRITY_SALT);
  }

  /**
   * Genera hash de integridad para todo el store
   */
  private generateStoreIntegrity(store: SecureStore): string {
    const data = `${store.fingerprint}:${store.createdAt}:${store.version}:${Object.keys(store.entries).length}`;
    return generateHash(data, INTEGRITY_SALT + this.fingerprint);
  }

  /**
   * Verifica la integridad de una entrada
   */
  private verifyEntryIntegrity(key: string, entry: RateLimitEntry): boolean {
    if (!entry._hash) return false;
    const expectedHash = this.generateEntryHash(key, entry);
    return entry._hash === expectedHash;
  }

  /**
   * Obtiene la entrada combinando memoria y storage
   * La memoria tiene prioridad (más difícil de manipular)
   */
  private getEntry(key: string): RateLimitEntry | null {
    const memEntry = this.memoryStore[key];
    const persistedEntry = this.persistedStore[key];

    // Si hay entrada en memoria, usarla
    if (memEntry) {
      return memEntry;
    }

    // Si hay entrada persistida, verificar integridad
    if (persistedEntry) {
      if (this.verifyEntryIntegrity(key, persistedEntry)) {
        // Copiar a memoria para futuras consultas
        this.memoryStore[key] = { ...persistedEntry };
        return persistedEntry;
      } else {
        // Manipulación detectada
        this.handleTamperingDetected('entry_integrity', key);
        // Retornar entrada bloqueada como penalización
        return this.createBlockedEntry();
      }
    }

    return null;
  }

  /**
   * Crea una entrada bloqueada como penalización
   */
  private createBlockedEntry(): RateLimitEntry {
    const now = Date.now();
    return {
      attempts: 999,
      firstAttempt: now,
      lastAttempt: now,
      blocked: true,
      blockedUntil: now + 600000, // 10 minutos de penalización
    };
  }

  /**
   * Maneja detección de manipulación
   */
  private handleTamperingDetected(type: string, context: string): void {
    this.tamperingDetected = true;
    this.tamperingCount++;

    console.warn(`[RateLimiter] Tampering detected: ${type}`, {
      context,
      count: this.tamperingCount,
      fingerprint: this.fingerprint,
    });

    // Si hay múltiples intentos de manipulación, penalizar más agresivamente
    if (this.tamperingCount >= 3) {
      // Bloquear todas las operaciones por un tiempo
      Object.keys(this.configs).forEach(operation => {
        const key = `tamper_penalty:${operation}`;
        this.memoryStore[key] = this.createBlockedEntry();
      });
    }
  }

  /**
   * Verifica si una operación está permitida
   */
  isAllowed(userId: string, operation: string): boolean {
    const key = this.getKey(userId, operation);
    const config = this.getConfig(operation);
    const now = Date.now();

    // Verificar penalización por manipulación
    if (this.tamperingDetected && this.tamperingCount >= 3) {
      const penaltyKey = `tamper_penalty:${operation}`;
      const penalty = this.memoryStore[penaltyKey];
      if (penalty && penalty.blockedUntil && now < penalty.blockedUntil) {
        return false;
      }
    }

    // Obtener o crear entrada
    let entry = this.getEntry(key);

    if (!entry) {
      // Primera vez, crear entrada
      entry = {
        attempts: 1,
        firstAttempt: now,
        lastAttempt: now,
      };
      entry._hash = this.generateEntryHash(key, entry);
      
      this.memoryStore[key] = entry;
      this.persistedStore[key] = entry;
      this.saveToStorage();
      return true;
    }

    // Verificar si está bloqueado
    if (entry.blocked && entry.blockedUntil) {
      if (now < entry.blockedUntil) {
        return false;
      } else {
        // Desbloquear y resetear
        entry.blocked = false;
        entry.blockedUntil = undefined;
        entry.attempts = 0;
        entry.firstAttempt = now;
      }
    }

    // Verificar si la ventana de tiempo ha expirado
    const windowExpired = now - entry.firstAttempt > config.windowMs;

    if (windowExpired) {
      // Resetear contador
      entry.attempts = 1;
      entry.firstAttempt = now;
      entry.lastAttempt = now;
      entry._hash = this.generateEntryHash(key, entry);
      
      this.memoryStore[key] = entry;
      this.persistedStore[key] = entry;
      this.saveToStorage();
      return true;
    }

    // Incrementar intentos
    entry.attempts++;
    entry.lastAttempt = now;

    // Verificar si excede el límite
    if (entry.attempts > config.maxAttempts) {
      // Bloquear si está configurado
      if (config.blockDurationMs) {
        entry.blocked = true;
        entry.blockedUntil = now + config.blockDurationMs;
      }
      entry._hash = this.generateEntryHash(key, entry);
      
      this.memoryStore[key] = entry;
      this.persistedStore[key] = entry;
      this.saveToStorage();
      return false;
    }

    entry._hash = this.generateEntryHash(key, entry);
    this.memoryStore[key] = entry;
    this.persistedStore[key] = entry;
    this.saveToStorage();
    return true;
  }

  /**
   * Obtiene información de rate limit para un usuario y operación
   */
  getStatus(userId: string, operation: string): {
    attempts: number;
    remaining: number;
    resetAt: number;
    blocked: boolean;
    blockedUntil?: number;
  } | null {
    const key = this.getKey(userId, operation);
    const entry = this.getEntry(key);
    const config = this.getConfig(operation);

    if (!entry) {
      return {
        attempts: 0,
        remaining: config.maxAttempts,
        resetAt: Date.now() + config.windowMs,
        blocked: false,
      };
    }

    return {
      attempts: entry.attempts,
      remaining: Math.max(0, config.maxAttempts - entry.attempts),
      resetAt: entry.firstAttempt + config.windowMs,
      blocked: entry.blocked || false,
      blockedUntil: entry.blockedUntil,
    };
  }

  /**
   * Resetea los límites para un usuario y operación específicos
   * NOTA: Esta función solo debe usarse en casos legítimos
   */
  reset(userId: string, operation: string): void {
    const key = this.getKey(userId, operation);
    delete this.memoryStore[key];
    delete this.persistedStore[key];
    this.saveToStorage();
  }

  /**
   * Resetea todos los límites para un usuario
   */
  resetUser(userId: string): void {
    Object.keys(this.memoryStore).forEach(key => {
      if (key.startsWith(`${userId}:`)) {
        delete this.memoryStore[key];
      }
    });
    Object.keys(this.persistedStore).forEach(key => {
      if (key.startsWith(`${userId}:`)) {
        delete this.persistedStore[key];
      }
    });
    this.saveToStorage();
  }

  /**
   * Limpia todas las entradas
   */
  clear(): void {
    this.memoryStore = {};
    this.persistedStore = {};
    this.saveToStorage();
  }

  /**
   * Limpia entradas expiradas
   */
  private cleanup(): void {
    const now = Date.now();
    let cleaned = false;

    const cleanStore = (store: RateLimitStore) => {
      Object.keys(store).forEach(key => {
        const entry = store[key];
        const [, operation] = key.split(':');
        const config = this.getConfig(operation);

        const windowExpired = now - entry.firstAttempt > config.windowMs + 300000;
        const blockExpired = entry.blockedUntil && now - entry.blockedUntil > 3600000;

        if (windowExpired || blockExpired) {
          delete store[key];
          cleaned = true;
        }
      });
    };

    cleanStore(this.memoryStore);
    cleanStore(this.persistedStore);

    if (cleaned) {
      this.saveToStorage();
    }
  }

  /**
   * Inicia limpieza automática periódica
   */
  private startCleanup(): void {
    if (this.cleanupInterval) {
      return;
    }

    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, this.CLEANUP_INTERVAL_MS);
  }

  /**
   * Detiene limpieza automática
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Guarda el estado en localStorage con verificación de integridad
   */
  private saveToStorage(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return;
      }

      const secureStore: SecureStore = {
        entries: this.persistedStore,
        fingerprint: this.fingerprint,
        createdAt: Date.now(),
        version: this.STORE_VERSION,
      };

      secureStore._integrity = this.generateStoreIntegrity(secureStore);

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(secureStore));
    } catch (error) {
      console.warn('Failed to save rate limiter state:', error);
    }
  }

  /**
   * Carga el estado desde localStorage con verificación de integridad
   */
  private loadFromStorage(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return;
      }

      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (!stored) {
        return;
      }

      const secureStore: SecureStore = JSON.parse(stored);

      // Verificar versión
      if (secureStore.version !== this.STORE_VERSION) {
        console.info('[RateLimiter] Version mismatch, resetting store');
        localStorage.removeItem(this.STORAGE_KEY);
        return;
      }

      // Verificar integridad del store completo
      const expectedIntegrity = this.generateStoreIntegrity(secureStore);
      if (secureStore._integrity !== expectedIntegrity) {
        this.handleTamperingDetected('store_integrity', 'full_store');
        localStorage.removeItem(this.STORAGE_KEY);
        return;
      }

      // Verificar que el fingerprint coincida (tolerante a cambios menores)
      // No bloquear si cambia el fingerprint, pero sí loguear
      if (secureStore.fingerprint !== this.fingerprint) {
        console.info('[RateLimiter] Browser fingerprint changed, data may be from different session');
      }

      // Verificar cada entrada
      const validEntries: RateLimitStore = {};
      let invalidCount = 0;

      Object.entries(secureStore.entries).forEach(([key, entry]) => {
        if (this.verifyEntryIntegrity(key, entry)) {
          validEntries[key] = entry;
        } else {
          invalidCount++;
        }
      });

      if (invalidCount > 0) {
        console.warn(`[RateLimiter] ${invalidCount} entries failed integrity check`);
        if (invalidCount > Object.keys(secureStore.entries).length / 2) {
          this.handleTamperingDetected('mass_entry_integrity', `${invalidCount} entries`);
        }
      }

      this.persistedStore = validEntries;
      this.cleanup();
    } catch (error) {
      console.warn('Failed to load rate limiter state:', error);
      this.persistedStore = {};
    }
  }

  /**
   * Obtiene estadísticas generales
   */
  getStats(): {
    totalKeys: number;
    blockedKeys: number;
    operations: string[];
    tamperingDetected: boolean;
    tamperingCount: number;
  } {
    const operations = new Set<string>();
    let blockedKeys = 0;

    // Combinar ambos stores para estadísticas
    const allKeys = new Set([
      ...Object.keys(this.memoryStore),
      ...Object.keys(this.persistedStore),
    ]);

    allKeys.forEach(key => {
      const [, operation] = key.split(':');
      operations.add(operation);

      const entry = this.memoryStore[key] || this.persistedStore[key];
      if (entry?.blocked) {
        blockedKeys++;
      }
    });

    return {
      totalKeys: allKeys.size,
      blockedKeys,
      operations: Array.from(operations),
      tamperingDetected: this.tamperingDetected,
      tamperingCount: this.tamperingCount,
    };
  }

  /**
   * Verifica si se detectó manipulación
   */
  isTamperingDetected(): boolean {
    return this.tamperingDetected;
  }

  /**
   * Obtiene conteo de intentos de manipulación
   */
  getTamperingCount(): number {
    return this.tamperingCount;
  }
}

// Exportar instancia única (singleton)
export const rateLimiter = new RateLimiter();

// Exportar la clase para testing o múltiples instancias
export default RateLimiter;
