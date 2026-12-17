import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useAccount, useReadContract, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import type { Address, Hex } from 'viem'
import { useGame } from '@/game/store'
import type { QuestId } from '@/game/data'
import { ESCROW_ADDRESS, ESCROW_CHAIN_ID, QUEST_INDEX, describeWalletError, escrowAbi } from './config'
import { useSigner } from './useSigner'

export type EscrowMode = 'onchain' | 'simulated'

interface Pending {
  questId: QuestId
  step: 'signing' | 'confirming'
}

interface EscrowCtx {
  configured: boolean
  mode: EscrowMode
  reason: 'not-deployed' | 'no-wallet' | null
  contract: Address | undefined
  wrongNetwork: boolean
  switching: boolean
  paused: boolean
  pool: bigint | undefined
  poolLoading: boolean
  poolFailed: boolean
  claimedToday: (questId: QuestId) => boolean
  isOwner: boolean
  refresh: () => void
  pending: Pending | null
  error: string | null
  claim: (questId: QuestId) => void
  switchNetwork: () => void
}

const Ctx = createContext<EscrowCtx | null>(null)

export function EscrowProvider({ children }: { children: ReactNode }) {
  const { dispatch } = useGame()
  const { address: wallet, chainId, isConnected } = useAccount()
  const { switchChain, isPending: switching } = useSwitchChain()
  const { writeContractAsync } = useWriteContract()
  const signer = useSigner()

  const configured = Boolean(ESCROW_ADDRESS)
  const base = { address: ESCROW_ADDRESS, abi: escrowAbi, chainId: ESCROW_CHAIN_ID } as const
  const poolQ = useReadContract({ ...base, functionName: 'poolBalance', query: { enabled: configured, refetchInterval: 15000 } })
  const pausedQ = useReadContract({ ...base, functionName: 'paused', query: { enabled: configured, refetchInterval: 15000 } })
  const ownerQ = useReadContract({ ...base, functionName: 'owner', query: { enabled: configured, refetchInterval: 60000 } })
  const maskQ = useReadContract({
    ...base,
    functionName: 'claimedMaskToday',
    args: wallet ? [wallet] : undefined,
    query: { enabled: configured && Boolean(wallet), refetchInterval: 15000 },
  })

  const [attempt, setAttempt] = useState<{ questId: QuestId; hash?: Hex } | null>(null)
  const [claimError, setClaimError] = useState<string | null>(null)
  const hash = attempt?.hash
  const receipt = useWaitForTransactionReceipt({ hash, chainId: ESCROW_CHAIN_ID })
  const handled = useRef<string | undefined>(undefined)

  const { refetch: refetchPool } = poolQ
  const { refetch: refetchMask } = maskQ
  const { refetch: refetchPaused } = pausedQ
  const isOwner = Boolean(wallet && ownerQ.data && ownerQ.data.toLowerCase() === wallet.toLowerCase())
  const refresh = useCallback(() => {
    void refetchPool()
    void refetchPaused()
    void refetchMask()
  }, [refetchPool, refetchPaused, refetchMask])

  const settled = Boolean(receipt.data) || receipt.isError
  const failed = receipt.data?.status === 'reverted' || receipt.isError
  const attemptQuest = attempt?.questId
  const pending = useMemo<Pending | null>(
    () => (attemptQuest && !settled ? { questId: attemptQuest, step: hash ? 'confirming' : 'signing' } : null),
    [attemptQuest, settled, hash],
  )
  const error = claimError ?? (attempt && failed ? 'The claim was rejected by the contract. It may already be claimed or the pool may be empty.' : null)

  useEffect(() => {
    if (!hash || !attempt || handled.current === hash) return
    if (receipt.data?.status === 'success') {
      handled.current = hash
      dispatch({ type: 'claimOnchain', questId: attempt.questId, tx: hash })
      void refetchPool()
      void refetchMask()
      toast.success('Reward claimed onchain. Đã nhận thưởng.')
    } else if (failed) {
      handled.current = hash
      void refetchPool()
      void refetchMask()
    }
  }, [receipt.data, failed, hash, attempt, dispatch, refetchPool, refetchMask])

  const mode: EscrowMode = configured && isConnected ? 'onchain' : 'simulated'
  const reason = !configured ? 'not-deployed' : !isConnected ? 'no-wallet' : null
  const wrongNetwork = isConnected && chainId !== ESCROW_CHAIN_ID

  const doClaim = useCallback(
    async (questId: QuestId) => {
      if (!ESCROW_ADDRESS || !wallet || pending) return
      setClaimError(null)
      setAttempt({ questId })
      try {
        const { account, connector } = await signer.prepare()
        const h = await writeContractAsync({
          account,
          connector,
          address: ESCROW_ADDRESS,
          abi: escrowAbi,
          functionName: 'claim',
          args: [QUEST_INDEX[questId]],
          chainId: ESCROW_CHAIN_ID,
        })
        setAttempt({ questId, hash: h })
      } catch (e) {
        setAttempt(null)
        const msg = describeWalletError(e)
        if (msg) setClaimError(msg)
      }
    },
    [wallet, pending, writeContractAsync, signer],
  )

  const value = useMemo<EscrowCtx>(
    () => ({
      configured,
      mode,
      reason,
      contract: ESCROW_ADDRESS,
      wrongNetwork,
      switching,
      paused: pausedQ.data === true,
      pool: poolQ.data,
      poolLoading: poolQ.isLoading,
      poolFailed: poolQ.isError,
      claimedToday: (questId) => (((maskQ.data ?? 0) >> QUEST_INDEX[questId]) & 1) === 1,
      isOwner,
      refresh,
      pending,
      error,
      claim: (questId) => {
        void doClaim(questId)
      },
      switchNetwork: () => switchChain({ chainId: ESCROW_CHAIN_ID }),
    }),
    [configured, mode, reason, wrongNetwork, switching, pausedQ.data, poolQ.data, poolQ.isLoading, poolQ.isError, maskQ.data, isOwner, refresh, pending, error, doClaim, switchChain],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useEscrow(): EscrowCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useEscrow must be used inside EscrowProvider')
  return ctx
}
