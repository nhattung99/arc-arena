import { useCallback } from 'react'
import { useAccount, useSwitchChain } from 'wagmi'
import { ESCROW_CHAIN_ID } from './config'

/**
 * Returns a function that makes sure the connected wallet is ready to sign on Arc Testnet.
 * It reads the wallet's live chain (not cached state) and, when needed, asks the wallet to
 * switch first. The result is passed to every write so it always uses the connected signer.
 */
export function useSigner() {
  const { address, connector, isConnected, isConnecting, isReconnecting } = useAccount()
  const { switchChainAsync } = useSwitchChain()

  const prepare = useCallback(async () => {
    if (!address || !connector || !isConnected) throw new Error('Wallet not connected')
    const live = await connector.getChainId()
    if (live !== ESCROW_CHAIN_ID) await switchChainAsync({ chainId: ESCROW_CHAIN_ID, connector })
    return { account: address, connector }
  }, [address, connector, isConnected, switchChainAsync])

  return { prepare, ready: isConnected && !isConnecting && !isReconnecting }
}
