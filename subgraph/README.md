# NexusLottery Subgraph

Subgraph para indexar eventos del contrato NexusLottery en BSC usando The Graph.

## 📋 Prerrequisitos

1. **Node.js** v18+
2. **Cuenta en The Graph Studio**: https://thegraph.com/studio/
3. **graph-cli** instalado globalmente:
   ```bash
   npm install -g @graphprotocol/graph-cli
   ```

## 🚀 Configuración Rápida

### 1. Instalar Dependencias

```bash
cd subgraph
npm install
```

### 2. Configurar el Subgraph

Edita `subgraph.yaml` y reemplaza:

```yaml
source:
  # Tu dirección de contrato desplegado
  address: "0xTU_CONTRATO_NEXUSLOTTERY"
  
  # Bloque donde se desplegó el contrato (para sync rápido)
  startBlock: 12345678
```

**Para BSC Mainnet:**
- network: `bsc`
- Obtén el bloque de: https://bscscan.com/tx/TU_TX_DEPLOY

**Para BSC Testnet:**
- network: `chapel`
- Obtén el bloque de: https://testnet.bscscan.com/tx/TU_TX_DEPLOY

### 3. Generar Código

```bash
npm run codegen
```

Esto genera tipos TypeScript desde el schema y ABI.

### 4. Compilar

```bash
npm run build
```

## 📤 Desplegar en The Graph Studio

### 1. Crear Subgraph en Studio

1. Ve a https://thegraph.com/studio/
2. Conecta tu wallet
3. Click "Create a Subgraph"
4. Nombre: `nexus-lottery` (o similar)
5. Selecciona "BNB Chain" como red

### 2. Autenticarse

```bash
graph auth --studio TU_DEPLOY_KEY
```

El deploy key lo encuentras en la página de tu subgraph en Studio.

### 3. Desplegar

```bash
# Mainnet
npm run deploy

# O testnet (cambia el nombre en package.json si es necesario)
npm run deploy:testnet
```

### 4. Verificar en Studio

- El subgraph tardará unos minutos en sincronizar
- Usa el Playground para probar queries
- Una vez synced, copia la Query URL

## ⚙️ Configurar Frontend

Una vez desplegado, configura estas variables en tu `.env` o Vercel:

```env
REACT_APP_ENABLE_GRAPHQL=true
REACT_APP_GRAPH_HTTP_ENDPOINT=https://api.studio.thegraph.com/query/XXXXX/nexus-lottery/version/latest
REACT_APP_GRAPH_WS_ENDPOINT=wss://api.studio.thegraph.com/query/XXXXX/nexus-lottery/version/latest
REACT_APP_GRAPH_CACHE_TIMEOUT=30000
```

## 🧪 Queries de Prueba

### Obtener Loterías Recientes

```graphql
{
  lotteries(first: 5, orderBy: id, orderDirection: desc) {
    id
    status
    priceTicketInUsdt
    amountCollectedInUsdt
    finalNumber
    countWinnersPerBracket
  }
}
```

### Obtener Tickets de Usuario

```graphql
{
  tickets(
    where: { owner: "0xtuaddress" }
    orderBy: purchasedAtTimestamp
    orderDirection: desc
  ) {
    id
    number
    lottery {
      id
      status
      finalNumber
    }
    claimed
  }
}
```

### Estadísticas del Protocolo

```graphql
{
  protocol(id: "1") {
    totalLotteries
    totalTicketsSold
    totalUsdtCollected
    totalUsdtDistributed
    totalUsers
  }
}
```

## 🔄 Actualizar el Subgraph

Si cambias el schema o mappings:

```bash
npm run codegen
npm run build
npm run deploy
```

## 📁 Estructura de Archivos

```
subgraph/
├── abis/
│   └── NexusLottery.json    # ABI del contrato
├── src/
│   └── mapping.ts           # Handlers de eventos
├── schema.graphql           # Entidades GraphQL
├── subgraph.yaml            # Configuración principal
├── package.json
└── README.md
```

## ❓ Solución de Problemas

### "Failed to deploy"
- Verifica que la dirección del contrato sea correcta
- Verifica que el startBlock sea el bloque de deployment
- Revisa que el ABI tenga todos los eventos

### "Subgraph failed"
- Revisa los logs en The Graph Studio
- Puede haber un error en los mappings

### "No data after sync"
- Verifica que haya eventos emitidos después del startBlock
- Prueba con un startBlock más bajo (aunque tardará más)
