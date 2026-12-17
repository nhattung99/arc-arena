import { useCallback } from 'react'
import { encodeFunctionData, type Abi, type Address, type Hex } from 'viem'
import { useAccount, useSendTransaction } from 'wagmi'
import { ESCROW_CHAIN_ID, errorCode, isUserRejection } from './config'
import { addArcChain, ensureArcChain, type Eip1193Provider } from './wallet'

interface Call {
  to: Address
  abi: Abi
  functionName: string
  args: readonly unknown[]
}

/**
 * Everything that talks to the connected wallet. All requests go through the connected
 * connector's own provider, so they reach the same wallet the user connected.
 */
export function useSigner() {
  const { address, connector, isConnected, isConnecting, isReconnecting } = useAccount()
  const { sendTransactionAsync } = useSendTransaction()

  const getProvider = useCallback(async (): Promise<Eip1193Provider> => {
    if (!address || !connector || !isConnected) throw new Error('Wallet not connected')
    const provider = (await connector.getProvider()) as Eip1193Provider | undefined
    if (!provider?.request) throw new Error('Wallet provider not available')
    return provider
  }, [address, connector, isConnected])

  /** Switch to Arc Testnet, adding the network first when the wallet does not know it. */
  const ensureChain = useCallback(async () => ensureArcChain(await getProvider()), [getProvider])

  /** Add Arc Testnet to the wallet (and switch to it). */
  const addChain = useCallback(async () => {
    const provider = await getProvider()
    await addArcChain(provider)
  }, [getProvider])

  /**
   * Sends a contract call from the connected account on Arc Testnet.
   * 1) ensure the chain, 2) send through wagmi with the connected connector,
   * 3) if that fails for a technical reason, send eth_sendTransaction on the connector's provider.
   */
  const send = useCallback(
    async ({ to, abi, functionName, args }: Call): Promise<Hex> => {
      if (!address || !connector) throw new Error('Wallet not connected')
      const provider = await getProvider()
      await ensureArcChain(provider)
      const data = encodeFunctionData({ abi, functionName, args })
      try {
        return await sendTransactionAsync({ account: address, connector, chainId: ESCROW_CHAIN_ID, to, data })
      } catch (err) {
        // A cancel, or a request the wallet already has open (-32002), must not be retried.
        if (isUserRejection(err) || errorCode(err) === -32002) throw err
        console.warn('[arc-arena] wagmi send failed, retrying with eth_sendTransaction on the wallet provider', err)
        const hash = await provider.request({ method: 'eth_sendTransaction', params: [{ from: address, to, data }] })
        return hash as Hex
      }
    },
    [address, connector, getProvider, sendTransactionAsync],
  )

  return { send, ensureChain, addChain, address, ready: isConnected && !isConnecting && !isReconnecting }
}
