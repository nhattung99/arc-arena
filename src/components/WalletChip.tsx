import { ConnectKitButton } from 'connectkit'
import { Wallet } from 'lucide-react'
import { erc20Abi, type Address } from 'viem'
import { arcTestnet } from 'viem/chains'
import { useAccount, useReadContract } from 'wagmi'
import { TokenUSDC } from '@web3icons/react'
import { getUsdc } from '@/onchain-facts'
import { formatUnitsFixed } from '@/onchain-money'
import { shortAddress } from '@/game/format'

const usdcFact = getUsdc(arcTestnet.id)

export function useWalletUsdc() {
  const { address, isConnected } = useAccount()
  const query = useReadContract({
    address: usdcFact?.address as Address | undefined,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: arcTestnet.id,
    query: { enabled: Boolean(address && usdcFact), refetchInterval: 20000 },
  })
  const text =
    query.data !== undefined && usdcFact ? formatUnitsFixed(query.data, usdcFact.decimals, 2) : null
  return { address, isConnected, balance: text, loading: query.isLoading, failed: query.isError }
}

export function WalletChip() {
  const { balance, loading, failed } = useWalletUsdc()
  return (
    <ConnectKitButton.Custom>
      {({ isConnected, show, address }) => (
        <button
          type="button"
          onClick={show}
          className="btn btn-white !min-h-[44px] !gap-2 !px-3"
          title={isConnected ? 'Wallet connected. Transactions are only sent when you confirm them in your wallet.' : 'Connect a wallet to see your Arc Testnet USDC balance'}
        >
          <Wallet size={16} />
          {isConnected && address ? (
            <span className="flex items-center gap-2 text-left leading-tight">
              <span className="num text-xs">{shortAddress(address)}</span>
              <span className="num flex items-center gap-1 rounded-full bg-mint/40 px-2 py-0.5 text-[11px]">
                <TokenUSDC variant="branded" size={14} />
                {loading ? '...' : failed ? 'n/a' : balance ?? '0.00'}
              </span>
            </span>
          ) : (
            <span className="text-xs">Connect wallet</span>
          )}
        </button>
      )}
    </ConnectKitButton.Custom>
  )
}
