# 🎰 Nexus Lottery

<div align="center">

![Nexus Lottery Logo](./Logo.png)

**Plataforma de Lotería Descentralizada en Binance Smart Chain**

[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-363636?logo=solidity)](https://soliditylang.org/)
[![React](https://img.shields.io/badge/React-18.2-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Chainlink VRF](https://img.shields.io/badge/Chainlink-VRF%20v2.5-375BD2?logo=chainlink)](https://chain.link/vrf)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

[Demo](#) • [Documentación](#-documentación-adicional) • [Reportar Bug](https://github.com/issues) • [Solicitar Feature](https://github.com/issues)

</div>

---

## 📖 Tabla de Contenidos

- [Descripción General](#-descripción-general)
- [Stack Tecnológico](#-stack-tecnológico)
- [Características Principales](#-características-principales)
- [Arquitectura del Sistema](#-arquitectura-del-sistema)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Instalación y Configuración](#-instalación-y-configuración)
- [Variables de Entorno](#-variables-de-entorno)
- [Scripts Disponibles](#-scripts-disponibles)
- [Smart Contracts](#-smart-contracts)
- [Frontend](#-frontend)
- [The Graph (Subgraph)](#-the-graph-subgraph)
- [Bot de Automatización](#-bot-de-automatización)
- [Seguridad](#-seguridad)
- [Testing](#-testing)
- [Deployment](#-deployment)
- [Documentación Adicional](#-documentación-adicional)
- [Contribución](#-contribución)
- [Licencia](#-licencia)
- [Disclaimer](#%EF%B8%8F-disclaimer)

---

## 🎯 Descripción General

**Nexus Lottery** es una plataforma de lotería descentralizada construida sobre Binance Smart Chain (BSC) que ofrece:

- **Transparencia Total**: Todos los tickets y resultados almacenados on-chain
- **Aleatoriedad Verificable**: Números ganadores generados con Chainlink VRF v2.5
- **No-Custodial**: Los usuarios mantienen control total de sus fondos
- **Automatización**: Bot para operaciones desatendidas 24/7

### Cómo Funciona

```mermaid
graph LR
    A[Usuario] -->|Compra Tickets| B[NexusLottery.sol]
    B -->|Almacena| C[(Blockchain)]
    D[Operator] -->|Cierra Lotería| B
    B -->|Solicita Random| E[RandomNumberGenerator.sol]
    E -->|VRF Request| F[Chainlink VRF v2.5]
    F -->|Callback| E
    E -->|Número Final| B
    B -->|Pago| A
```

---

## 🛠️ Stack Tecnológico

### Frontend
| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| React | 18.2 | Framework UI |
| TypeScript | 5.2 | Type Safety |
| Webpack | 5.101 | Bundler |
| Styled Components | 6.0 | Estilos CSS-in-JS |
| Framer Motion | 10.18 | Animaciones |
| Ethers.js | 6.15 | Interacción Web3 |
| Zustand | 4.5 | State Management |
| React Query | 5.90 | Server State |

### Smart Contracts
| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| Solidity | 0.8.20 | Lenguaje de contratos |
| Hardhat | 3.0 | Framework de desarrollo |
| OpenZeppelin | 4.9.6 | Contratos base seguros |
| Chainlink | 1.5 | VRF v2.5 para aleatoriedad |

### Infraestructura
| Tecnología | Propósito |
|------------|-----------|
| The Graph | Indexación de eventos |
| Vercel | Hosting frontend |
| BSC | Blockchain |
| USDT (BEP-20) | Token de pago |

---

## ✨ Características Principales

### 🎫 Sistema de Lotería
- **6 Niveles de Premio**: Gana con 1-6 números coincidentes
- **Formato de Ticket**: `1XXXXXX` (7 dígitos, prefijo fijo '1')
- **Coincidencias Consecutivas**: De izquierda a derecha
- **Compras Múltiples**: Hasta 100 tickets por transacción
- **Descuentos por Volumen**: Escalables según cantidad

### 💰 Distribución de Premios (Configurable)
```
Bracket 5 (6 números): 50% del pozo
Bracket 4 (5 números): 20% del pozo
Bracket 3 (4 números): 15% del pozo
Bracket 2 (3 números): 10% del pozo
Bracket 1 (2 números):  5% del pozo
Treasury Fee:          10% (configurable)
```

### 🔗 Multi-Wallet Support
- 🦊 MetaMask
- 🛡️ Trust Wallet
- 🔵 Coinbase Wallet
- 🟡 Binance Chain Wallet
- 🔗 WalletConnect

### 🔔 Sistema de Notificaciones
- Resultados de sorteos
- Premios ganados
- Tickets comprados
- Alertas de jackpot
- Service Worker para offline

### 🛡️ Seguridad Empresarial
- Rate Limiting (Token Bucket + Sliding Window)
- Sanitización de entrada (XSS, SQL injection)
- Validación multicapa de transacciones
- Detección de front-running
- Monitoreo con Sentry

---

## 🏗️ Arquitectura del Sistema

```mermaid
graph TB
    subgraph "Frontend (React)"
        UI[Componentes UI]
        Hooks[Custom Hooks]
        Store[Zustand Store]
        GQL[GraphQL Client]
    end
    
    subgraph "Blockchain (BSC)"
        NL[NexusLottery.sol]
        RNG[RandomNumberGenerator.sol]
        USDT[USDT Token]
    end
    
    subgraph "Servicios Externos"
        TG[The Graph]
        VRF[Chainlink VRF v2.5]
        Vercel[Vercel Hosting]
    end
    
    subgraph "Automatización"
        Bot[bot-manager.js]
    end
    
    UI --> Hooks
    Hooks --> Store
    Hooks --> GQL
    GQL -->|Fallback| NL
    GQL --> TG
    TG --> NL
    NL --> USDT
    NL --> RNG
    RNG --> VRF
    Bot --> NL
```

---

## 📁 Estructura del Proyecto

```
lottery-platform/
├── 📂 src/                          # Código fuente frontend
│   ├── 📂 components/               # Componentes React (36 archivos)
│   │   ├── Animations/              # AnimatedCounter, CountdownTimer, NumbersBall
│   │   ├── Charts/                  # PrizeDistributionChart
│   │   ├── ErrorBoundary/           # Manejo de errores React
│   │   ├── Footer/                  # Footer del sitio
│   │   ├── Header/                  # Navegación y wallet
│   │   ├── Pages/                   # Home, FAQ, HowToPlay, Winners
│   │   ├── Tickets/                 # BuyTicket, UserTickets, modales
│   │   └── UI/                      # Button, Card, Modal, Spinner, etc.
│   │
│   ├── 📂 hooks/                    # Custom Hooks
│   │   ├── useLottery.ts            # ~1300 líneas - Lógica principal
│   │   ├── useWeb3.ts               # Conexión multi-wallet
│   │   └── index.ts                 # Exports
│   │
│   ├── 📂 store/                    # Estado global (Zustand)
│   │   ├── index.ts                 # Store setup
│   │   ├── types.ts                 # TypeScript types
│   │   └── slices/                  # 6 slices
│   │       ├── lotterySlice.ts      # Estado de lotería
│   │       ├── web3Slice.ts         # Estado Web3
│   │       ├── transactionSlice.ts  # Transacciones pendientes
│   │       ├── notificationSlice.ts # Notificaciones
│   │       ├── performanceSlice.ts  # Métricas
│   │       └── uiSlice.ts           # Estado UI
│   │
│   ├── 📂 graphql/                  # Cliente The Graph
│   │   ├── client.ts                # GraphQL client con cache
│   │   ├── queries.ts               # Queries definidas
│   │   ├── types.ts                 # TypeScript types
│   │   └── index.ts                 # Exports
│   │
│   ├── 📂 contracts/                # Smart Contracts y ABIs
│   │   ├── solidity/
│   │   │   ├── NexusLottery.sol     # ~700 líneas - Contrato principal
│   │   │   └── RandomNumberGenerator.sol  # ~131 líneas - VRF
│   │   ├── interfaces/
│   │   │   ├── INexusLottery.sol
│   │   │   └── IRandomNumberGenerator.sol
│   │   ├── NexusLotteryABI.json     # ABI exportado
│   │   ├── RandomNumberGeneratorABI.json
│   │   ├── TokenABI.json            # ERC20 ABI
│   │   └── README.md
│   │
│   ├── 📂 utils/                    # Utilidades (15 archivos)
│   │   ├── contractHelpers.ts       # Interacciones con contratos
│   │   ├── contractValidator.ts     # Validación de contratos
│   │   ├── rateLimiter.ts           # Rate limiting avanzado
│   │   ├── securityEnhancements.ts  # Seguridad
│   │   ├── winnersDataService.ts    # Servicio de ganadores
│   │   ├── ticketNumbers.ts         # Lógica de números
│   │   ├── errorHandler.ts          # Manejo de errores
│   │   ├── errorMonitoring.ts       # Sentry integration
│   │   ├── analytics.ts             # Tracking de eventos
│   │   ├── logger.ts                # Sistema de logging
│   │   └── ethers.ts                # Configuración Ethers.js
│   │
│   ├── 📂 config/                   # Configuración
│   │   ├── environment.ts           # Variables de entorno
│   │   └── security.ts              # Config de seguridad
│   │
│   ├── 📂 theme/                    # Sistema de temas
│   │   ├── theme.ts
│   │   ├── colors.ts
│   │   └── responsive.ts
│   │
│   ├── App.tsx                      # Componente raíz
│   ├── index.tsx                    # Entry point
│   └── index.css                    # Estilos globales
│
├── 📂 scripts/                      # Scripts operacionales
│   ├── bot-manager.js               # ⭐ Bot de automatización completo
│   ├── start-lottery.js             # Iniciar nueva lotería
│   ├── close-lottery.js             # Cerrar lotería activa
│   ├── draw-lottery.js              # Ejecutar sorteo
│   ├── buy-tickets.js               # Comprar tickets (testing)
│   ├── check-vrf-status.js          # Verificar estado VRF
│   ├── diagnose-lottery.js          # Diagnóstico del sistema
│   ├── emergency.js                 # Acciones de emergencia
│   ├── deploy-testnet-complete.js   # Deploy en testnet
│   ├── deploy-mainnet-complete.js   # Deploy en mainnet
│   └── deploy-to-vercel.js          # Helper de deploy Vercel
│
├── 📂 subgraph/                     # The Graph subgraph
│   ├── schema.graphql               # Entidades GraphQL
│   ├── subgraph.yaml                # Configuración
│   ├── src/mapping.ts               # Event handlers
│   ├── abis/                        # ABIs para indexación
│   └── README.md                    # Guía de deployment
│
├── 📂 config/                       # Configuración por entorno
│   ├── production.env
│   └── testnet.env
│
├── 📂 public/                       # Assets públicos
├── 📂 artifacts/                    # Artefactos de compilación
├── 📂 build/                        # Build de producción
│
├── hardhat.config.js                # Configuración Hardhat
├── webpack.simple.config.cjs        # Configuración Webpack
├── tsconfig.json                    # Configuración TypeScript
├── package.json                     # Dependencias y scripts
├── vercel.json                      # Configuración Vercel
├── .env.example                     # Template de variables
└── README.md                        # Este archivo
```

---

## 🔧 Instalación y Configuración

### Prerrequisitos

- **Node.js** 18+ (recomendado 20 LTS)
- **npm** 9+ o **yarn** 1.22+
- Wallet Web3 (MetaMask, Trust Wallet, etc.)
- Fondos en BSC (BNB para gas, USDT para tickets)

### Instalación

```bash
# 1. Clonar el repositorio
git clone <repository-url>
cd lottery-platform

# 2. Instalar dependencias
npm install

# 3. Copiar template de variables de entorno
cp .env.example .env

# 4. Configurar variables (ver sección siguiente)

# 5. Iniciar en modo desarrollo
npm run dev
```

---

## ⚙️ Variables de Entorno

### `.env` - Configuración Completa

```env
# ============================================
# 🔐 Backend / Scripts (SENSIBLE)
# ============================================
PRIVATE_KEY=                          # Private key del operador (NUNCA compartir)
BSCSCAN_API_KEY=                      # API key para verificación de contratos

# ============================================
# 🌐 RPC URLs
# ============================================
BSC_TESTNET_RPC=https://data-seed-prebsc-1-s1.binance.org:8545/
BSC_MAINNET_RPC=https://bsc-dataseed.binance.org/
REACT_APP_BSC_TESTNET_RPC=https://data-seed-prebsc-1-s1.binance.org:8545/
REACT_APP_BSC_MAINNET_RPC=https://bsc-dataseed.binance.org/
REACT_APP_FALLBACK_RPC=https://bsc-dataseed1.defibit.io/

# ============================================
# 🔗 Chainlink VRF v2.5
# ============================================
# Testnet (Chapel)
VRF_COORDINATOR_TESTNET=0x6A2AAd07396B36Fe02a22b33cf443582f682c82f
VRF_KEY_HASH_TESTNET=0xd4bb89654db74673a187bd804519e65e3f71a52bc55f11da7601a13dcf505314
VRF_SUBSCRIPTION_ID_TESTNET=

# Mainnet (BSC)
VRF_COORDINATOR_MAINNET=0xc587d9053cd1118f25F645F9E08BB98c9712A4EE
VRF_KEY_HASH_MAINNET=0x114f3da0a805b6a67d6e9cd2ec746f7028f1b7376365af575cfea3550dd1aa04
VRF_SUBSCRIPTION_ID_MAINNET=

VRF_CALLBACK_GAS_LIMIT=500000

# ============================================
# 📋 Contratos (Completar después del deploy)
# ============================================
REACT_APP_LOTTERY_CONTRACT_ADDRESS=
REACT_APP_USDT_CONTRACT_ADDRESS=0x55d398326f99059fF775485246999027B3197955
REACT_APP_RNG_CONTRACT_ADDRESS=

# Tokens por red
USDT_TOKEN_TESTNET=0x337610d27c682E347C9cD60BD4b3b107C9d34dDd
USDT_TOKEN_MAINNET=0x55d398326f99059fF775485246999027B3197955

# ============================================
# ⚙️ Configuración de App
# ============================================
REACT_APP_ENVIRONMENT=development     # development | production
REACT_APP_NETWORK=testnet             # testnet | mainnet
REACT_APP_CHAIN_ID=97                 # 97 (testnet) | 56 (mainnet)
REACT_APP_APP_NAME="Nexus Lottery"
REACT_APP_OWNER_ADDRESS=
REACT_APP_TICKET_PRICE=5
REACT_APP_MAX_TICKETS_PER_PURCHASE=100
REACT_APP_DRAW_FREQUENCY=86400

# ============================================
# 🎰 Configuración de Lotería (Scripts)
# ============================================
TICKET_PRICE_USDT=5
LOTTERY_INTERVAL=86400                # 24 horas en segundos
DISCOUNT_DIVISOR=300                  # Divisor para descuentos
REWARDS_BREAKDOWN=0,500,1000,1500,2000,5000  # % por bracket (suma = 10000)
TREASURY_FEE=1000                     # 10% = 1000 basis points
AUTO_INJECTION=true

# ============================================
# 📊 The Graph (GraphQL)
# ============================================
REACT_APP_ENABLE_GRAPHQL=false
REACT_APP_GRAPH_HTTP_ENDPOINT=
REACT_APP_GRAPH_WS_ENDPOINT=
REACT_APP_GRAPH_CACHE_TIMEOUT=30000

# ============================================
# 🎯 Features
# ============================================
REACT_APP_ENABLE_BULK_DISCOUNTS=true
REACT_APP_ENABLE_NOTIFICATIONS=true
REACT_APP_ENABLE_MULTI_WALLET=true
REACT_APP_ENABLE_RATE_LIMITING=true
REACT_APP_ENABLE_ANALYTICS=true
REACT_APP_ENABLE_ERROR_TRACKING=true
REACT_APP_ENABLE_SECURITY_MONITORING=true

# ============================================
# 🔍 Monitoreo (Opcional)
# ============================================
REACT_APP_VERCEL_ANALYTICS_ID=
REACT_APP_SENTRY_DSN=
REACT_APP_SENTRY_ENVIRONMENT=production
```

> [!IMPORTANT]
> **Nunca commits el archivo `.env` con claves privadas.** Está incluido en `.gitignore`.

---

## 🚀 Scripts Disponibles

### Desarrollo

```bash
npm run dev              # Servidor de desarrollo con hot reload
npm run start            # Igual que dev, abre navegador automáticamente
npm run build            # Build de producción
npm run serve            # Servir build localmente (puerto 3000)
npm run clean            # Limpiar cache y build
```

### Testing

```bash
npm test                 # Ejecutar tests
npm run test:watch       # Tests en modo watch
npm run test:coverage    # Tests con reporte de cobertura
npm run test:ci          # Tests para CI/CD
```

### Smart Contracts

```bash
# Deploy completo (RNG + NexusLottery)
npm run deploy:testnet   # Deploy en BSC Testnet
npm run deploy:mainnet   # Deploy en BSC Mainnet (¡CUIDADO!)

# Operaciones de lotería
npm run start:lottery:testnet   # Iniciar nueva lotería (testnet)
npm run start:lottery:mainnet   # Iniciar nueva lotería (mainnet)
```

### Deployment Frontend

```bash
npm run deploy:vercel    # Deploy a Vercel (producción)
npm run deploy:preview   # Preview en Vercel
npm run deploy:netlify   # Deploy a Netlify
```

### Auditoría

```bash
npm run audit:security   # Auditoría de seguridad npm
npm run audit:licenses   # Verificar licencias de dependencias
```

---

## 📜 Smart Contracts

### NexusLottery.sol

**Ubicación**: `src/contracts/solidity/NexusLottery.sol`
**Líneas**: ~700
**Licencia**: MIT

#### Funcionalidades

| Función | Rol | Descripción |
|---------|-----|-------------|
| `buyTickets()` | Usuario | Comprar tickets (array de números) |
| `claimTickets()` | Usuario | Reclamar premios |
| `viewLottery()` | Público | Ver información de lotería |
| `viewUserInfoForLotteryId()` | Público | Ver tickets de usuario |
| `startLottery()` | Operador | Iniciar nueva lotería |
| `closeLottery()` | Operador | Cerrar lotería para sorteo |
| `drawFinalNumberAndMakeLotteryClaimable()` | Operador | Ejecutar sorteo |
| `injectFunds()` | Injector | Inyectar fondos al pozo |
| `setOperatorAndTreasuryAndInjectorAddresses()` | Owner | Configurar roles |

#### Estados de Lotería

```mermaid
stateDiagram-v2
    [*] --> Pending: Deploy
    Pending --> Open: startLottery()
    Open --> Close: closeLottery()
    Close --> Claimable: drawFinalNumber()
    Claimable --> [*]: Premios reclamados
```

### RandomNumberGenerator.sol

**Ubicación**: `src/contracts/solidity/RandomNumberGenerator.sol`
**Líneas**: 131
**Licencia**: MIT

Integra **Chainlink VRF v2.5** para generar números aleatorios verificables.

```solidity
// Rango de números generados
randomResult = uint32(1000000 + (randomness % 1000000));
// Resultado: 1,000,000 - 1,999,999
```

#### Parámetros VRF

| Parámetro | Valor Default | Descripción |
|-----------|---------------|-------------|
| `requestConfirmations` | 3 | Bloques de confirmación |
| `callbackGasLimit` | 500,000 | Gas para callback |
| `numWords` | 1 | Números random solicitados |

### Formato de Tickets

```
Ticket: 1234567
        │└─────┴─ 6 dígitos del usuario (0-9 cada uno)
        └─────── Prefijo fijo '1'

Rango válido: 1,000,000 - 1,999,999
```

### Mecánica de Coincidencias

Las coincidencias se cuentan **consecutivamente desde la izquierda**:

```
Número Ganador: 1234567

Tu Ticket: 1234567 → ✅ 6 coincidencias (JACKPOT!)
Tu Ticket: 1234500 → ✅ 4 coincidencias
Tu Ticket: 1230000 → ✅ 2 coincidencias
Tu Ticket: 1100000 → ✅ 1 coincidencia
Tu Ticket: 1543210 → ❌ 0 coincidencias (primer dígito diferente)
```

---

## 🖥️ Frontend

### Arquitectura de Componentes

```mermaid
graph TB
    App --> Header
    App --> Router
    Router --> Home
    Router --> FAQ
    Router --> HowToPlay
    Router --> Winners
    
    Home --> Hero
    Home --> NextDrawCard
    Home --> BuyTicket
    Home --> WinningNumbers
    Home --> RewardBrackets
    Home --> CheckPrizesSection
    Home --> UserTickets
```

### Custom Hooks

#### `useLottery()` (~1300 líneas)

Hook principal que encapsula toda la lógica de lotería:

```typescript
const {
  // Estado de lotería
  currentLotteryId,
  ticketPrice,
  jackpot,
  timeUntilDraw,
  isOpen,
  lotteryStatus,
  winningNumbers,
  
  // Estado de usuario
  usdtBalance,
  isApproved,
  userTickets,
  unclaimedWinningTickets,
  
  // Acciones
  buyTickets,
  claimTicket,
  claimAllPrizes,
  approveUsdt,
  refreshData,
  
  // Datos de premios
  rewardsBreakdown,
  usdtPerBracket,
  countWinnersPerBracket,
  prizePool,
  
  // Estado de carga
  loading,
  error,
} = useLottery();
```

#### `useWeb3()`

Manejo de conexión multi-wallet:

```typescript
const {
  account,
  chainId,
  isConnected,
  connect,
  disconnect,
  switchNetwork,
  multiWallet: {
    availableWallets,
    connectSpecificWallet,
    setPreferredWallet,
  }
} = useWeb3();
```

### State Management (Zustand)

6 slices organizados por dominio:

| Slice | Propósito |
|-------|-----------|
| `lotterySlice` | Estado de lotería actual |
| `web3Slice` | Conexión y network |
| `transactionSlice` | Transacciones pendientes |
| `notificationSlice` | Cola de notificaciones |
| `performanceSlice` | Métricas de rendimiento |
| `uiSlice` | Estado de UI (modales, etc.) |

---

## 📊 The Graph (Subgraph)

### Ubicación

`subgraph/`

### Entidades Indexadas

```graphql
type Lottery @entity {
  id: ID!
  status: Int!
  startTime: BigInt!
  endTime: BigInt!
  priceTicketInUsdt: BigInt!
  amountCollectedInUsdt: BigInt!
  finalNumber: Int
  countWinnersPerBracket: [Int!]!
  rewardsPerBracket: [BigInt!]!
  tickets: [Ticket!]! @derivedFrom(field: "lottery")
}

type Ticket @entity {
  id: ID!
  number: Int!
  owner: User!
  lottery: Lottery!
  claimed: Boolean!
  purchasedAtTimestamp: BigInt!
  purchasedAtBlock: BigInt!
}

type User @entity {
  id: ID!
  tickets: [Ticket!]! @derivedFrom(field: "owner")
  totalTicketsPurchased: BigInt!
  totalPrizeClaimed: BigInt!
}

type Protocol @entity {
  id: ID!
  totalLotteries: BigInt!
  totalTicketsSold: BigInt!
  totalUsdtCollected: BigInt!
  totalUsdtDistributed: BigInt!
  totalUsers: BigInt!
}
```

### Despliegue

```bash
cd subgraph
npm install
npm run codegen
npm run build
graph auth --studio TU_DEPLOY_KEY
npm run deploy
```

### Configuración Frontend

```env
REACT_APP_ENABLE_GRAPHQL=true
REACT_APP_GRAPH_HTTP_ENDPOINT=https://api.studio.thegraph.com/query/XXXXX/nexus-lottery/version/latest
```

---

## 🤖 Bot de Automatización

### `scripts/bot-manager.js`

Bot unificado que ejecuta el ciclo completo de lotería automáticamente:

```mermaid
graph LR
    A[Check Status] --> B{¿Estado?}
    B -->|Pending/Claimable| C[Start Lottery]
    B -->|Open & Expirado| D[Close Lottery]
    B -->|Close| E[Draw & Wait VRF]
    E --> F[Make Claimable]
    C --> G[Wait Interval]
    D --> G
    F --> G
    G --> A
```

### Configuración del Bot

```env
BOT_CHECK_INTERVAL=60        # Segundos entre checks
LOTTERY_INTERVAL=86400       # Duración de lotería (24h)
TICKET_PRICE_USDT=5
DISCOUNT_DIVISOR=300
REWARDS_BREAKDOWN=0,500,1000,1500,2000,5000
TREASURY_FEE=1000
AUTO_INJECTION=true
```

### Ejecución

```bash
# Testnet
node scripts/bot-manager.js

# Con logs persistentes
node scripts/bot-manager.js 2>&1 | tee logs/bot.log

# Como servicio (PM2)
pm2 start scripts/bot-manager.js --name lottery-bot
```

### Scripts Individuales

| Script | Propósito |
|--------|-----------|
| `start-lottery.js` | Iniciar nueva lotería |
| `close-lottery.js` | Cerrar lotería activa |
| `draw-lottery.js` | Ejecutar sorteo (después de VRF) |
| `check-vrf-status.js` | Verificar estado de Chainlink VRF |
| `diagnose-lottery.js` | Diagnóstico completo del sistema |
| `emergency.js` | Acciones de emergencia |
| `buy-tickets.js` | Comprar tickets (testing) |

---

## 🔒 Seguridad

### Smart Contracts

- ✅ **OpenZeppelin**: `Ownable`, `ReentrancyGuard`, `SafeERC20`
- ✅ **Chainlink VRF**: Aleatoriedad criptográficamente segura
- ✅ **Tickets Inmutables**: No hay función para modificar después de compra
- ✅ **`notContract`**: Bloquea llamadas desde contratos
- ✅ **Límites de Gas**: Máximo 100 tickets por transacción
- ✅ **Validación de Rangos**: Tickets entre 1,000,000 y 1,999,999

### Frontend

#### Rate Limiting

```typescript
// Límites por operación
CONNECT_WALLET: { maxRequests: 5, windowMs: 60000 }   // 5/min
BUY_TICKETS: { maxRequests: 10, windowMs: 60000 }     // 10/min
CONTRACT_CALL: { maxRequests: 30, windowMs: 60000 }   // 30/min
```

#### Tiers de Usuario

| Tier | Requisito | Multiplicador |
|------|-----------|---------------|
| Bronze | Default | 1x |
| Silver | >20 tickets | 1.2x |
| Gold | >50 tickets | 1.5x |
| Platinum | >100 tickets | 2x |

### Headers de Seguridad (Vercel)

```json
{
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": "default-src 'self'; ..."
}
```

### Sanitización de Entrada

```typescript
InputSanitizer.validateEthereumAddress(address);
InputSanitizer.validateNumbers(numbers);
InputSanitizer.validateAmount(amount);
TransactionValidator.validateTransactionParams(params);
```

---

## 🧪 Testing

### Estructura de Tests

```
src/utils/__tests__/
├── contractValidator.test.ts
├── rateLimiter.test.ts
├── errorMonitoring.test.ts
└── README.md
```

### Comandos

```bash
npm test                    # Todos los tests
npm run test:watch          # Modo watch
npm run test:coverage       # Reporte de cobertura
npm run test:ci             # Para CI/CD
```

### Cobertura Objetivo

- **Statements**: >85%
- **Branches**: >80%
- **Functions**: >85%
- **Lines**: >85%

---

## 🚀 Deployment

### Deploy de Contratos

```bash
# 1. Configurar .env con PRIVATE_KEY y RPCs

# 2. Deploy en Testnet
npm run deploy:testnet

# 3. Copiar direcciones a .env
# REACT_APP_LOTTERY_CONTRACT_ADDRESS=0x...
# REACT_APP_RNG_CONTRACT_ADDRESS=0x...

# 4. Configurar Chainlink VRF
# - Crear subscription en vrf.chain.link
# - Agregar RNG como consumer
# - Fondear con LINK

# 5. (Opcional) Deploy subgraph

# 6. Deploy en Mainnet (cuando esté listo)
npm run deploy:mainnet
```

### Deploy Frontend

```bash
# Opción 1: Vercel (recomendado)
npm run deploy:vercel

# Opción 2: Netlify
npm run deploy:netlify

# Opción 3: Build manual
npm run build
# Subir carpeta 'build/' a cualquier hosting estático
```

### Checklist Pre-Production

- [ ] Variables de entorno configuradas
- [ ] Contratos verificados en BSCScan
- [ ] Chainlink VRF subscription con suficiente LINK
- [ ] Roles configurados (operator, treasury, injector)
- [ ] Tests pasando
- [ ] Subgraph sincronizado (si aplica)
- [ ] Sentry/monitoreo configurado
- [ ] Bot de automatización funcionando

---

## 📚 Documentación Adicional

| Documento | Descripción |
|-----------|-------------|
| [TECHNICAL_DOCS.md](./TECHNICAL_DOCS.md) | Documentación técnica completa |
| [FUNCIONALIDADES_CONTRATOS.md](./FUNCIONALIDADES_CONTRATOS.md) | Guía de funciones por rol |
| [ANALISIS_SEGURIDAD_TICKETS.md](./ANALISIS_SEGURIDAD_TICKETS.md) | Análisis de seguridad |
| [subgraph/README.md](./subgraph/README.md) | Guía del subgraph |
| [src/contracts/README.md](./src/contracts/README.md) | Documentación de contratos |

---

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

### Estándares

- TypeScript estricto
- Tests para nuevas funcionalidades
- Documentación actualizada
- Seguir patrones existentes

---

## 📝 Changelog

### v3.0.0 - "Nexus Edition" (Actual)

**Contratos**:
- ✅ NexusLottery con Chainlink VRF v2.5
- ✅ Sistema de 5 niveles de premios
- ✅ Coincidencias consecutivas desde izquierda

**Frontend**:
- ✅ React 18 + TypeScript + Webpack 5
- ✅ Zustand state management (6 slices)
- ✅ Multi-wallet support (5 wallets)
- ✅ GraphQL client con fallback RPC
- ✅ Rate limiting avanzado
- ✅ Animaciones con Framer Motion

**Infraestructura**:
- ✅ The Graph subgraph
- ✅ Bot de automatización unificado
- ✅ Vercel deployment con CSP

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver [LICENSE](./LICENSE) para más detalles.

---

## ⚠️ Disclaimer

> [!CAUTION]
> **Este proyecto es software en desarrollo. Úsalo bajo tu propio riesgo.**

### Antes de Producción

1. ⚠️ **Auditoría de Seguridad**: Contratar auditoría profesional
2. ⚠️ **Testing Extensivo**: Probar exhaustivamente en testnet
3. ⚠️ **Cumplimiento Legal**: Verificar legalidad en tu jurisdicción
4. ⚠️ **Chainlink VRF**: Fondear subscription con suficiente LINK
5. ⚠️ **Monitoreo 24/7**: Implementar alertas y monitoreo
6. ⚠️ **Plan de Emergencia**: Tener procedimientos de respuesta

### Riesgos Conocidos

- Smart contracts pueden tener vulnerabilidades no detectadas
- Fluctuaciones de gas pueden afectar transacciones
- Cambios en BSC pueden impactar funcionalidad
- Riesgos regulatorios según jurisdicción

**Los desarrolladores NO se responsabilizan por pérdidas de fondos.**

---

<div align="center">

**Hecho con ❤️ por el equipo de Nexus Lottery**

⭐ Si este proyecto te fue útil, considera darle una estrella en GitHub

[⬆ Volver arriba](#-nexus-lottery)

</div>
