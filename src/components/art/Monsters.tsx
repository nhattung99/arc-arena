import { Blush, Eye, INK, Mouth, OUT, Shadow, type ArtProps } from './parts'

export function JellySlime({ mood }: ArtProps) {
  return (
    <g>
      <Shadow w={66} />
      <path d="M92 118Q100 88 108 118Z" fill="#ff8fc7" {...OUT} />
      <path d="M28 192Q18 124 100 114Q182 124 172 192Q100 208 28 192Z" fill="#ff8fc7" {...OUT} />
      <path d="M46 150Q48 132 66 128" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.75" />
      <circle cx="140" cy="132" r="4" fill="#fff" opacity="0.7" />
      <Eye cx={76} cy={156} r={11} mood={mood} side="l" />
      <Eye cx={124} cy={156} r={11} mood={mood} side="r" />
      <Mouth cx={100} cy={172} w={9} mood={mood} />
      <Blush cx={56} cy={172} rx={9} ry={5.5} />
      <Blush cx={144} cy={172} rx={9} ry={5.5} />
    </g>
  )
}

export function SpookyBat({ mood }: ArtProps) {
  return (
    <g>
      <Shadow />
      <path d="M62 124Q14 108 8 56Q32 72 44 62Q44 88 70 98Z" fill="#6b4bd6" {...OUT} />
      <path d="M138 124Q186 108 192 56Q168 72 156 62Q156 88 130 98Z" fill="#6b4bd6" {...OUT} />
      <ellipse cx="82" cy="190" rx="12" ry="8" fill="#ffb35a" {...OUT} />
      <ellipse cx="118" cy="190" rx="12" ry="8" fill="#ffb35a" {...OUT} />
      <path d="M62 82L56 36L92 64Z" fill="#8a6bff" {...OUT} />
      <path d="M138 82L144 36L108 64Z" fill="#8a6bff" {...OUT} />
      <circle cx="100" cy="130" r="56" fill="#8a6bff" {...OUT} />
      <ellipse cx="100" cy="146" rx="36" ry="30" fill="#cbb8ff" stroke={INK} strokeWidth="3" />
      <Eye cx={76} cy={122} r={11} mood={mood} side="l" />
      <Eye cx={124} cy={122} r={11} mood={mood} side="r" />
      <Mouth cx={100} cy={146} w={8} mood={mood} />
      {mood !== 'hurt' && mood !== 'ko' && (
        <>
          <path d="M91 148L94 158L98 148Z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M102 148L106 158L109 148Z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        </>
      )}
      <Blush cx={60} cy={142} />
      <Blush cx={140} cy={142} />
    </g>
  )
}

export function GrumpyShroom({ mood }: ArtProps) {
  const grumpy = mood === 'idle'
  return (
    <g>
      <Shadow />
      <path d="M68 108Q62 186 80 198H120Q138 186 132 108Z" fill="#fff0d6" {...OUT} />
      <ellipse cx="82" cy="196" rx="16" ry="9" fill="#fff0d6" {...OUT} />
      <ellipse cx="118" cy="196" rx="16" ry="9" fill="#fff0d6" {...OUT} />
      <path d="M22 112Q24 34 100 32Q176 34 178 112Q100 128 22 112Z" fill="#ff6b7a" {...OUT} />
      <circle cx="58" cy="76" r="13" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="108" cy="58" r="10" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="146" cy="86" r="14" fill="#fff" stroke={INK} strokeWidth="3" />
      <Eye cx={86} cy={146} r={9} mood={mood} side="l" />
      <Eye cx={114} cy={146} r={9} mood={mood} side="r" />
      {grumpy && (
        <>
          <path d="M72 128L96 138M128 128L104 138" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M90 168Q100 160 110 168" stroke={INK} strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </>
      )}
      {!grumpy && <Mouth cx={100} cy={166} w={8} mood={mood} />}
      <Blush cx={76} cy={162} rx={7} ry={4.5} />
      <Blush cx={124} cy={162} rx={7} ry={4.5} />
    </g>
  )
}
