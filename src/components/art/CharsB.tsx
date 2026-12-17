import { Blush, Eye, INK, Mouth, OUT, Shadow, type ArtProps } from './parts'

export function BabyDragon({ mood }: ArtProps) {
  return (
    <g>
      <Shadow />
      {/* tail */}
      <path d="M126 180Q180 192 178 148L190 140L172 130Q166 164 126 166Z" fill="#7ae582" {...OUT} />
      {/* wings */}
      <path d="M62 138Q20 108 22 76Q54 84 74 118Z" fill="#ffb35a" {...OUT} />
      <path d="M138 138Q180 108 178 76Q146 84 126 118Z" fill="#ffb35a" {...OUT} />
      {/* feet */}
      <ellipse cx="80" cy="193" rx="18" ry="11" fill="#7ae582" {...OUT} />
      <ellipse cx="120" cy="193" rx="18" ry="11" fill="#7ae582" {...OUT} />
      {/* body */}
      <ellipse cx="100" cy="158" rx="38" ry="36" fill="#7ae582" {...OUT} />
      <ellipse cx="100" cy="166" rx="23" ry="25" fill="#fff0b8" stroke={INK} strokeWidth="3" />
      <path d="M84 156H116M86 168H114M90 180H110" stroke="#f3c869" strokeWidth="3" strokeLinecap="round" />
      <circle cx="64" cy="158" r="10" fill="#7ae582" {...OUT} />
      <circle cx="136" cy="158" r="10" fill="#7ae582" {...OUT} />
      {/* horns and spikes */}
      <path d="M62 64L46 30L82 52Z" fill="#ffd25e" {...OUT} />
      <path d="M138 64L154 30L118 52Z" fill="#ffd25e" {...OUT} />
      <path d="M86 50L100 30L114 50Z" fill="#ffb35a" {...OUT} />
      {/* head */}
      <ellipse cx="100" cy="94" rx="53" ry="46" fill="#7ae582" {...OUT} />
      <ellipse cx="100" cy="110" rx="29" ry="20" fill="#b6f5b9" stroke={INK} strokeWidth="3" />
      <circle cx="90" cy="106" r="2.8" fill={INK} />
      <circle cx="110" cy="106" r="2.8" fill={INK} />
      <Eye cx={75} cy={86} r={9.5} mood={mood} side="l" />
      <Eye cx={125} cy={86} r={9.5} mood={mood} side="r" />
      <Mouth cx={100} cy={116} w={8} mood={mood} />
      <Blush cx={58} cy={104} />
      <Blush cx={142} cy={104} />
    </g>
  )
}

export function NinjaCat({ mood }: ArtProps) {
  const fur = '#3a4268'
  return (
    <g>
      <Shadow />
      {/* tail */}
      <path d="M128 184Q192 196 172 132" stroke={INK} strokeWidth="21" strokeLinecap="round" fill="none" />
      <path d="M128 184Q192 196 172 132" stroke={fur} strokeWidth="14" strokeLinecap="round" fill="none" />
      {/* legs */}
      <ellipse cx="82" cy="192" rx="17" ry="11" fill={fur} {...OUT} />
      <ellipse cx="118" cy="192" rx="17" ry="11" fill={fur} {...OUT} />
      {/* body */}
      <path d="M70 142Q70 130 84 130H116Q130 130 130 142V176Q130 190 116 190H84Q70 190 70 176Z" fill={fur} {...OUT} />
      <rect x="70" y="160" width="60" height="10" fill="#ff6b7a" stroke={INK} strokeWidth="3" />
      {/* arms */}
      <circle cx="62" cy="154" r="12" fill={fur} {...OUT} />
      <circle cx="140" cy="146" r="12" fill={fur} {...OUT} />
      <path d="M158 116L163 130L177 135L163 140L158 154L153 140L139 135L153 130Z" fill="#dbe5f5" {...OUT} strokeWidth="3" />
      {/* scarf */}
      <path d="M72 134Q100 146 128 134L132 148Q100 160 68 148Z" fill="#ff6b7a" {...OUT} />
      <path d="M126 140L162 162L150 166L166 182L124 152Z" fill="#ff6b7a" {...OUT} />
      {/* ears */}
      <path d="M52 72L48 24L90 50Z" fill={fur} {...OUT} />
      <path d="M148 72L152 24L110 50Z" fill={fur} {...OUT} />
      <path d="M56 58L55 38L72 50Z" fill="#ffb3c1" />
      <path d="M144 58L145 38L128 50Z" fill="#ffb3c1" />
      {/* head */}
      <ellipse cx="100" cy="94" rx="54" ry="46" fill={fur} {...OUT} />
      <ellipse cx="100" cy="104" rx="41" ry="30" fill="#ffe9d6" stroke={INK} strokeWidth="3" />
      <Eye cx={79} cy={102} r={8.5} mood={mood} side="l" />
      <Eye cx={121} cy={102} r={8.5} mood={mood} side="r" />
      <path d="M95 112L105 112L100 118Z" fill="#ff7d93" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <Mouth cx={100} cy={120} w={6} mood={mood} />
      <path d="M62 112L40 108M62 118L42 124M138 112L160 108M138 118L158 124" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <Blush cx={66} cy={114} rx={7} ry={4.5} />
      <Blush cx={134} cy={114} rx={7} ry={4.5} />
      {/* headband */}
      <path d="M47 76Q100 56 153 76L151 92Q100 74 49 92Z" fill="#ff6b7a" {...OUT} />
      <path d="M152 80L182 70L172 84L186 96L152 92Z" fill="#ff6b7a" {...OUT} />
      <rect x="84" y="66" width="32" height="20" rx="5" fill="#dbe5f5" {...OUT} strokeWidth="3" />
      <path d="M100 70L106 76L100 82L94 76Z" fill="#7cc8ff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </g>
  )
}

export function WiseOwl({ mood }: ArtProps) {
  const brown = '#c28a55'
  const cream = '#fff0d6'
  return (
    <g>
      <Shadow />
      {/* wings */}
      <ellipse cx="52" cy="140" rx="17" ry="36" transform="rotate(14 52 140)" fill="#a8764a" {...OUT} />
      <ellipse cx="148" cy="140" rx="17" ry="36" transform="rotate(-14 148 140)" fill="#a8764a" {...OUT} />
      {/* feet */}
      <ellipse cx="82" cy="198" rx="15" ry="7" fill="#ffb35a" {...OUT} />
      <ellipse cx="118" cy="198" rx="15" ry="7" fill="#ffb35a" {...OUT} />
      {/* body */}
      <ellipse cx="100" cy="146" rx="50" ry="52" fill={brown} {...OUT} />
      <ellipse cx="100" cy="158" rx="33" ry="38" fill={cream} stroke={INK} strokeWidth="3" />
      <path d="M84 150Q90 156 96 150M104 150Q110 156 116 150M90 164Q96 170 102 164M98 176Q104 182 110 176" stroke="#d9a76a" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* book */}
      <g transform="rotate(-6 100 172)">
        <rect x="68" y="158" width="64" height="34" rx="5" fill="#5aa9ff" {...OUT} />
        <rect x="73" y="162" width="25" height="26" rx="2" fill="#fff" />
        <rect x="102" y="162" width="25" height="26" rx="2" fill="#fff" />
        <path d="M78 170H93M78 177H93M107 170H122M107 177H122" stroke="#9db4d6" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {/* ear tufts */}
      <path d="M50 64L42 20L88 46Z" fill={brown} {...OUT} />
      <path d="M150 64L158 20L112 46Z" fill={brown} {...OUT} />
      {/* head */}
      <ellipse cx="100" cy="90" rx="58" ry="46" fill={brown} {...OUT} />
      <circle cx="77" cy="92" r="27" fill={cream} stroke={INK} strokeWidth="3" />
      <circle cx="123" cy="92" r="27" fill={cream} stroke={INK} strokeWidth="3" />
      <circle cx="77" cy="92" r="17" fill="#ffd25e" />
      <circle cx="123" cy="92" r="17" fill="#ffd25e" />
      <Eye cx={77} cy={92} r={8.5} mood={mood} side="l" />
      <Eye cx={123} cy={92} r={8.5} mood={mood} side="r" />
      {/* glasses */}
      <circle cx="77" cy="92" r="21" fill="none" stroke="#6b3a1d" strokeWidth="4" />
      <circle cx="123" cy="92" r="21" fill="none" stroke="#6b3a1d" strokeWidth="4" />
      <path d="M97 90Q100 86 103 90" stroke="#6b3a1d" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M94 104H106L100 120Z" fill="#ffb35a" {...OUT} strokeWidth="3" />
      {mood === 'attack' && <path d="M96 112H104" stroke={INK} strokeWidth="3" strokeLinecap="round" />}
      <Blush cx={58} cy={112} rx={7} ry={4.5} />
      <Blush cx={142} cy={112} rx={7} ry={4.5} />
      {/* grad cap */}
      <path d="M76 56V72Q100 84 124 72V56Z" fill="#2f2670" {...OUT} />
      <path d="M48 50L100 30L152 50L100 70Z" fill="#3b2f7a" {...OUT} />
      <path d="M152 50V74" stroke="#ffd25e" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="152" cy="78" r="5" fill="#ffd25e" stroke={INK} strokeWidth="2.4" />
    </g>
  )
}
