import { hexToNumber, numberToHex } from 'viem'
import { requireChain } from '@/onchain-facts'
import { ESCROW_CHAIN_ID, errorCode } from './config'

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown }) => Promise<unknown>
}

const isUnrecognizedChain = (err: unknown): boolean => {
  if (errorCode(err) === 4902) return true
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase()
  return msg.includes('unrecognized chain') || msg.includes('not been added') || msg.includes('add the chain')
}

/** Params for wallet_addEthereumChain, built from the app's chain facts. */
export function arcChainParams() {
  const chain = requireChain(ESCROW_CHAIN_ID)
  return {
    chainId: numberToHex(ESCROW_CHAIN_ID), // 0x4cef52
    chainName: chain.name,
    // On Arc the native (gas) view of USDC has 18 decimals. The ERC-20 view has 6.
    nativeCurrency: { name: chain.nativeCurrency.symbol, symbol: chain.nativeCurrency.symbol, decimals: chain.nativeCurrency.decimals },
    rpcUrls: chain.rpcUrls,
    blockExplorerUrls: [chain.explorerBase],
  }
}

export async function addArcChain(provider: Eip1193Provider): Promise<void> {
  await provider.request({ method: 'wallet_addEthereumChain', params: [arcChainParams()] })
}

async function switchArcChain(provider: Eip1193Provider): Promise<void> {
  await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: numberToHex(ESCROW_CHAIN_ID) }] })
}

/**
 * Makes sure the wallet behind `provider` is on Arc Testnet: switch, and when the wallet does not
 * know the chain (4902), add it with full parameters and switch again.
 */
export async function ensureArcChain(provider: Eip1193Provider): Promise<void> {
  const current = hexToNumber((await provider.request({ method: 'eth_chainId' })) as `0x${string}`)
  if (current === ESCROW_CHAIN_ID) return
  try {
    await switchArcChain(provider)
  } catch (err) {
    if (!isUnrecognizedChain(err)) throw err
    await addArcChain(provider)
    await switchArcChain(provider)
  }
}
