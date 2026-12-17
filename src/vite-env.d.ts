/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** QuestPoolEscrow address on Arc Testnet. Leave empty until the contract is deployed. */
  readonly VITE_QUEST_POOL_ESCROW_ADDRESS?: string
}
