import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Coins, Landmark, Loader2, Network } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { toast } from 'sonner'
import { erc20Abi, type Address, type Hex } from 'viem'
import { useAccount, useReadContract, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { ESCROW_CHAIN_ID, escrowAbi } from '@/escrow/config'
import { useEscrow } from '@/escrow/EscrowProvider'
import { USDC_DECIMALS, getUsdc } from '@/onchain-facts'
import { formatUnitsFixed, parseUsdc } from '@/onchain-money'

type Kind = 'approve' | 'fund'

/** Owner-approved initial pool funding, in USDC. */
const PRESET = '50'

const usdcFact = getUsdc(ESCROW_CHAIN_ID)

function parseAmount(text: string): bigint | null {
  try {
    const v = parseUsdc(text)
    return v > 0n ? v : null
  } catch {
    return null
  }
}

/** Owner-only: approve exactly the amount, then fund the pool. Each step is signed by the owner in their wallet. */
export function FundPool() {
  const e = useEscrow()
  const { address: wallet } = useAccount()
  const [text, setText] = useState(PRESET)
  const [tx, setTx] = useState<{ kind: Kind; hash?: Hex } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const handled = useRef<string | undefined>(undefined)
  const { writeContractAsync } = useWriteContract()

  const amount = useMemo(() => parseAmount(text), [text])
  const token = usdcFact?.address as Address | undefined
  const enabled = Boolean(wallet && e.contract && token)

  const allowanceQ = useReadContract({
    address: token,
    abi: erc20Abi,
    functionName: 'allowance',
    args: wallet && e.contract ? [wallet, e.contract] : undefined,
    chainId: ESCROW_CHAIN_ID,
    query: { enabled, refetchInterval: 10000 },
  })
  const balanceQ = useReadContract({
    address: token,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: wallet ? [wallet] : undefined,
    chainId: ESCROW_CHAIN_ID,
    query: { enabled, refetchInterval: 10000 },
  })
  const receipt = useWaitForTransactionReceipt({ hash: tx?.hash, chainId: ESCROW_CHAIN_ID })
  const { refetch: refetchAllowance } = allowanceQ
  const { refetch: refetchBalance } = balanceQ
  const { refresh } = e

  const settled = Boolean(receipt.data) || receipt.isError
  const failed = receipt.data?.status === 'reverted' || receipt.isError
  const busy = Boolean(tx) && !settled
  const succeeded = tx && receipt.data?.status === 'success' ? tx.kind : null

  useEffect(() => {
    const hash = tx?.hash
    if (!hash || handled.current === hash || !settled) return
    handled.current = hash
    void refetchAllowance()
    void refetchBalance()
    refresh()
    if (receipt.data?.status === 'success') {
      toast.success(tx.kind === 'approve' ? 'Approval confirmed. Đã cho phép.' : 'Pool funded. Đã nạp quỹ.')
    }
  }, [settled, tx, receipt.data, refetchAllowance, refetchBalance, refresh])

  if (!e.configured || !e.contract || !token || !e.isOwner) return null

  const allowance = allowanceQ.data ?? 0n
  const balance = balanceQ.data
  const approved = amount !== null && allowance >= amount
  const enough = amount !== null && balance !== undefined && balance >= amount
  const shown = amount ? formatUnitsFixed(amount, USDC_DECIMALS, 2) : text

  const send = async (kind: Kind) => {
    if (!amount || !e.contract) return
    setErr(null)
    setTx({ kind })
    try {
      const hash =
        kind === 'approve'
          ? await writeContractAsync({ address: token, abi: erc20Abi, functionName: 'approve', args: [e.contract, amount], chainId: ESCROW_CHAIN_ID })
          : await writeContractAsync({ address: e.contract, abi: escrowAbi, functionName: 'fund', args: [amount], chainId: ESCROW_CHAIN_ID })
      setTx({ kind, hash })
    } catch (error) {
      setTx(null)
      const m = (error instanceof Error ? error.message : '').toLowerCase()
      if (!m.includes('user rejected') && !m.includes('user denied') && !m.includes('rejected the request')) {
        setErr('The transaction was not sent. Please try again. Giao dịch chưa được gửi.')
      }
    }
  }

  const status = busy
    ? tx?.hash
      ? `Confirming ${tx.kind === 'approve' ? 'approval' : 'funding'} on Arc Testnet... Đang xác nhận.`
      : 'Confirm in your wallet... Xác nhận trong ví.'
    : failed
      ? 'The last transaction failed onchain. Giao dịch thất bại.'
      : succeeded === 'fund'
        ? 'Pool funded. Đã nạp quỹ thành công.'
        : succeeded === 'approve'
          ? 'Approval confirmed. Now fund the pool. Đã cho phép, hãy nạp quỹ.'
          : null

  return (
    <section className="card overflow-hidden" aria-label="Fund pool (owner only)">
      <div className="flex items-center justify-between border-b-[3px] border-ink bg-grape px-4 py-2">
        <span className="flex items-center gap-2 font-display text-sm font-bold"><Landmark size={16} /> Fund pool · Nạp quỹ</span>
        <span className="label-caps rounded-full border-2 border-ink bg-white px-2.5 py-0.5 !text-ink">Owner only</span>
      </div>
      <div className="grid gap-3 p-4">
        <p className="text-xs text-ink/70 text-pretty">You are the pool owner. Two wallet transactions, signed by you: approve the exact amount, then fund. Gas is paid in USDC too, so keep a little extra. Bạn là chủ quỹ: ký 2 giao dịch trong ví.</p>
        <label className="grid gap-1 text-xs font-bold" htmlFor="fund-amount">
          Amount (USDC) · Số tiền
          <div className="flex min-h-[48px] items-center gap-2 rounded-2xl border-[3px] border-ink bg-white px-3">
            <TokenUSDC variant="branded" size={20} />
            <input
              id="fund-amount"
              inputMode="decimal"
              value={text}
              onChange={(ev) => setText(ev.target.value)}
              disabled={busy}
              className="num min-w-0 flex-1 bg-transparent font-display text-lg font-bold outline-none"
            />
            <button type="button" className="chip" onClick={() => setText(PRESET)} disabled={busy}>{PRESET}</button>
          </div>
        </label>
        {amount === null && <p className="text-xs font-bold text-[#c0283d]">Enter a valid amount (up to 6 decimals). Nhập số tiền hợp lệ.</p>}
        <p className="num text-xs font-semibold text-ink/65">
          Your USDC: {balance === undefined ? '...' : formatUnitsFixed(balance, USDC_DECIMALS, 2)} · Allowance: {formatUnitsFixed(allowance, USDC_DECIMALS, 2)}
        </p>
        {amount !== null && balance !== undefined && !enough && (
          <p className="text-xs font-bold text-[#c0283d]">Not enough USDC in your wallet. Use Get test USDC in the sidebar. Không đủ USDC.</p>
        )}
        {e.paused && <p className="text-xs font-bold text-[#c0283d]">The pool is paused. Unpause before funding. Quỹ đang tạm dừng.</p>}

        {e.wrongNetwork ? (
          <button type="button" className="btn btn-sun" disabled={e.switching} onClick={e.switchNetwork}>
            <Network size={16} /> {e.switching ? 'Switching...' : 'Switch to Arc Testnet'}
          </button>
        ) : (
          <div className="grid gap-2">
            <button type="button" className="btn btn-sky" disabled={busy || !amount || approved} onClick={() => void send('approve')}>
              {busy && tx?.kind === 'approve' ? <Loader2 size={16} className="animate-spin" /> : approved ? <Check size={16} /> : <Coins size={16} />}
              {approved ? `1. Approved ${shown} USDC · Đã cho phép` : `1. Approve exactly ${shown} USDC · Cho phép`}
            </button>
            <button type="button" className="btn btn-mint shine" disabled={busy || !amount || !approved || !enough || e.paused} onClick={() => void send('fund')}>
              {busy && tx?.kind === 'fund' ? <Loader2 size={16} className="animate-spin" /> : <Landmark size={16} />}
              2. Fund pool {shown} USDC · Nạp quỹ
            </button>
          </div>
        )}
        {status && <p role="status" className="rounded-xl bg-sky/25 p-2.5 text-xs font-bold text-pretty">{status}</p>}
        {err && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/20 p-2.5 text-xs font-bold text-pretty">{err}</p>}
      </div>
    </section>
  )
}
