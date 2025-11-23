# 🔄 Transfer/Swap/Bridge API Documentation

## Universal Transfer Endpoint

### `POST /api/wallet/transfer`

Endpoint inteligente que maneja automáticamente:
- ✅ **Transferencias nativas** (mismo token, misma red)
- ✅ **Swaps** (diferentes tokens, misma red)
- ⏳ **Bridge cross-chain** (diferentes redes) - Coming soon

**Authentication**: ❌ No requiere autenticación - Endpoint público

> ℹ️ Este endpoint solo **prepara** las transacciones. El frontend es responsable de firmar y ejecutar con la wallet del usuario (MetaMask, WalletConnect, etc.).

---

## Request Body

```typescript
{
  from: string;          // Address del que envía
  to: string;            // Address del que recibe
  amount: string;        // Amount en wei/units (string para BigInt)
  fromChainId: number;   // Chain ID origen (ej: 8453 = Base)
  toChainId: number;     // Chain ID destino
  fromToken: string;     // Token address origen (0xEeee...eEeE para ETH nativo)
  toToken: string;       // Token address destino
  slippage?: number;     // Slippage % (opcional, default: 1)
  privateKey?: string;   // Opcional: para auto-ejecutar
}
```

### Token Addresses

**ETH/Native Token**: Use `0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE`

**Common Tokens Base (8453)**:
- USDC: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- WETH: `0x4200000000000000000000000000000000000006`
- DAI: `0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb`

---

## Response Format

```typescript
{
  type: 'native' | 'swap' | 'bridge';  // Tipo de operación detectado
  chainId: number;                      // Chain donde ejecutar
  needsApproval?: boolean;              // Si necesita approval previo
  approval?: {                          // Transacción de approval (si aplica)
    to: string;
    data: string;
    value: string;
  };
  transaction: {                        // Transacción principal a firmar
    to: string;
    data: string;
    value: string;
    from: string;
  };
  estimatedGas?: string;                // Gas estimado
  quote?: any;                          // Info del quote (para swaps)
}
```

---

## Usage Examples

### 1️⃣ Transferencia Nativa de ETH

Enviar ETH nativo en la misma red:

```bash
POST /api/wallet/transfer
Content-Type: application/json

{
  "from": "0xYourAddress",
  "to": "0xRecipientAddress",
  "amount": "1000000000000000",  // 0.001 ETH en wei
  "fromChainId": 8453,            // Base
  "toChainId": 8453,              // Base
  "fromToken": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
  "toToken": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE"
}
```

**Response**:
```json
{
  "type": "native",
  "chainId": 8453,
  "needsApproval": false,
  "transaction": {
    "to": "0xRecipientAddress",
    "data": "0x",
    "value": "1000000000000000",
    "from": "0xYourAddress"
  },
  "estimatedGas": "21000"
}
```

**Frontend Usage**:
```typescript
// Usar con ethers.js o viem
const tx = response.transaction;
const hash = await wallet.sendTransaction({
  to: tx.to,
  data: tx.data,
  value: tx.value,
});
```

---

### 2️⃣ Transferencia de Token ERC20

Enviar USDC:

```bash
POST /api/wallet/transfer
Content-Type: application/json

{
  "from": "0xYourAddress",
  "to": "0xRecipientAddress",
  "amount": "1000000",  // 1 USDC (6 decimales)
  "fromChainId": 8453,
  "toChainId": 8453,
  "fromToken": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",  // USDC Base
  "toToken": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
}
```

**Response**:
```json
{
  "type": "native",
  "chainId": 8453,
  "needsApproval": false,
  "transaction": {
    "to": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",  // USDC contract
    "data": "0xa9059cbb000000000000000000000000RecipientAddress00000000000000000000000000000000000000000000000000000000000F4240",
    "value": "0",
    "from": "0xYourAddress"
  },
  "estimatedGas": "65000"
}
```

---

### 3️⃣ Swap: ETH → USDC

Intercambiar ETH por USDC en la misma red:

```bash
POST /api/wallet/transfer
Content-Type: application/json

{
  "from": "0xYourAddress",
  "to": "0xYourAddress",  // Los USDC van al mismo address (o puedes poner otro)
  "amount": "1000000000000000",  // 0.001 ETH
  "fromChainId": 8453,
  "toChainId": 8453,
  "fromToken": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",  // ETH
  "toToken": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",    // USDC
  "slippage": 1  // 1%
}
```

**Response**:
```json
{
  "type": "swap",
  "chainId": 8453,
  "needsApproval": false,  // No necesita porque es ETH nativo
  "transaction": {
    "to": "0x1111111254EEB25477B68fb85Ed929f73A960582",  // 1inch Router
    "data": "0x12aa3caf...",  // Calldata del swap
    "value": "1000000000000000",
    "from": "0xYourAddress"
  },
  "estimatedGas": "180000",
  "quote": {
    "dstAmount": "3245000",  // ~3.24 USDC que recibirás
    "srcAmount": "1000000000000000",
    "protocols": [...],
    "gas": "180000"
  }
}
```

**Frontend Usage**:
```typescript
```typescript
const response = await fetch('/api/wallet/transfer', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(transferData),
});

const result = await response.json();

// Si necesita approval, ejecutar primero
if (result.needsApproval && result.approval) {
  const approvalTx = await wallet.sendTransaction({
    to: result.approval.to,
    data: result.approval.data,
    value: result.approval.value,
  });
  await approvalTx.wait();
}

// Ejecutar swap
const swapTx = await wallet.sendTransaction({
  to: result.transaction.to,
  data: result.transaction.data,
  value: result.transaction.value,
});

console.log('Swap hash:', swapTx.hash);
```

---

### 4️⃣ Swap con Approval: USDC → DAI

```bash
POST /api/wallet/transfer
Content-Type: application/json

{
  "from": "0xYourAddress",
  "to": "0xYourAddress",
  "amount": "1000000",  // 1 USDC
  "fromChainId": 8453,
  "toChainId": 8453,
  "fromToken": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",  // USDC
  "toToken": "0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb",    // DAI
  "slippage": 1
}
```

**Response** (si necesita approval):
```json
{
  "type": "swap",
  "chainId": 8453,
  "needsApproval": true,  // ⚠️ Requiere approval primero
  "approval": {
    "to": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",  // USDC contract
    "data": "0x095ea7b3...",  // approve(spender, amount)
    "value": "0"
  },
  "transaction": {
    "to": "0x1111111254EEB25477B68fb85Ed929f73A960582",
    "data": "0x12aa3caf...",
    "value": "0",
    "from": "0xYourAddress"
  },
  "estimatedGas": "180000",
  "quote": {
    "dstAmount": "998234567890123456",  // ~0.998 DAI
    "srcAmount": "1000000"
  }
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Invalid transfer parameters",
  "error": "Bad Request"
}
```

### 401 Unauthorized
**❌ Ya no aplica** - El endpoint es público y no requiere autenticación.

### 503 Service Unavailable
```json
{
  "statusCode": 503,
  "message": "1inch API key not configured",
  "error": "Service Unavailable"
}
```

---

## Implementation Guide

### Complete Flow

```typescript
import { ethers } from 'ethers';

async function executeTransfer() {
  // 1. Prepare transfer
  const transferData = {
    from: wallet.address,
    to: recipientAddress,
    amount: ethers.parseEther('0.001').toString(),
    fromChainId: 8453,  // Base
    toChainId: 8453,
    fromToken: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',  // ETH
    toToken: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',    // USDC
    slippage: 1,
  };

  // 2. Get transaction from API
  const response = await fetch('http://localhost:4000/api/wallet/transfer', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(transferData),
  });

  const result = await response.json();
  console.log('Operation type:', result.type);

  // 3. Handle approval if needed
  if (result.needsApproval && result.approval) {
    console.log('Approving token...');
    const approvalTx = await wallet.sendTransaction({
      to: result.approval.to,
      data: result.approval.data,
      value: result.approval.value,
    });
    console.log('Approval tx:', approvalTx.hash);
    await approvalTx.wait();
    console.log('Approved!');
  }

  // 4. Execute main transaction
  console.log('Executing transfer...');
  const tx = await wallet.sendTransaction({
    to: result.transaction.to,
    data: result.transaction.data,
    value: result.transaction.value,
  });

  console.log('Transaction sent:', tx.hash);
  
  // 5. Wait for confirmation
  const receipt = await tx.wait();
  console.log('Confirmed in block:', receipt.blockNumber);

  return receipt;
}
```

---

## Chain IDs Reference

| Network | Chain ID |
|---------|----------|
| Ethereum Mainnet | 1 |
| Polygon | 137 |
| Base | 8453 |
| Arbitrum | 42161 |
| Optimism | 10 |
| Avalanche | 43114 |
| BSC | 56 |

---

## Common Token Addresses

### Base (8453)
- **Native ETH**: `0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE`
- **USDC**: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- **WETH**: `0x4200000000000000000000000000000000000006`
- **DAI**: `0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb`

### Ethereum (1)
- **Native ETH**: `0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE`
- **USDC**: `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48`
- **USDT**: `0xdAC17F958D2ee523a2206206994597C13D831ec7`
- **DAI**: `0x6B175474E89094C44Da98b954EedeAC495271d0F`

---

## Limitations & Future Features

### Current Limitations
- ⏳ Cross-chain bridge not yet implemented (use Stargate/Axelar separately)
- ⏳ Auto-execution with privateKey not implemented (security risk)
- ⏳ Multi-hop swaps not optimized

### Coming Soon
- 🔜 Cross-chain bridge integration (Stargate, LayerZero)
- 🔜 Multi-hop routing optimization
- 🔜 Gas estimation improvements
- 🔜 Transaction simulation before sending
- 🔜 MEV protection options

---

## Tips & Best Practices

1. **Always check `needsApproval`**: Execute approval first if required
2. **Use appropriate slippage**: 1% for stablecoins, 2-5% for volatile tokens
3. **Parse amounts correctly**: Use ethers.parseUnits() with correct decimals
4. **Handle errors gracefully**: Network issues, insufficient balance, etc.
5. **Test on testnet first**: Use Base Sepolia (84532) before mainnet
6. **Monitor gas prices**: High gas = expensive swaps

---

## Testing

### With curl

```bash
# Native transfer (ETH)
curl -X POST http://localhost:4000/api/wallet/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "from": "0xYourAddress",
    "to": "0xRecipient",
    "amount": "1000000000000000",
    "fromChainId": 8453,
    "toChainId": 8453,
    "fromToken": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    "toToken": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE"
  }'

# Swap (ETH → USDC)
curl -X POST http://localhost:4000/api/wallet/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "from": "0xYourAddress",
    "to": "0xYourAddress",
    "amount": "1000000000000000",
    "fromChainId": 8453,
    "toChainId": 8453,
    "fromToken": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    "toToken": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    "slippage": 1
  }'
```

---

**Need help?** Check the main [API_DOCS.md](./API_DOCS.md) or open an issue!
