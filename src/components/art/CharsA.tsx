import { Blush, Eye, INK, Mouth, OUT, Shadow, type ArtProps } from './parts'

export function PandaKnight({ mood }: ArtProps) {
  return (
    <g>
      <Shadow />
      {/* plume */}
      <rect x="93" y="14" width="14" height="30" rx="7" fill="#ff6b7a" {...OUT} />
      {/* legs */}
      <rect x="68" y="174" width="28" height="28" rx="13" fill="#2a2f4a" {...OUT} />
      <rect x="104" y="174" width="28" height="28" rx="13" fill="#2a2f4a" {...OUT} />
      {/* sword */}
      <rect x="150" y="88" width="10" height="60" rx="4" fill="#f1f6ff" {...OUT} />
      <rect x="141" y="144" width="28" height="8" rx="4" fill="#ffcf4a" {...OUT} />
      {/* torso armor */}
      <path d="M68 134Q68 124 80 124H120Q132 124 132 134V176Q132 186 120 186H80Q68 186 68 176Z" fill="#cfd9ea" {...OUT} />
      <rect x="68" y="162" width="64" height="10" fill="#ffcf4a" stroke={INK} strokeWidth="3" />
      <path d="M100 132L110 144L100 156L90 144Z" fill="#ffcf4a" {...OUT} strokeWidth="2.6" />
      {/* arms and hands */}
      <circle cx="64" cy="146" r="13" fill="#2a2f4a" {...OUT} />
      <circle cx="152" cy="150" r="13" fill="#2a2f4a" {...OUT} />
      {/* shield */}
      <path d="M20 128H62V156Q62 176 41 186Q20 176 20 156Z" fill="#5aa9ff" {...OUT} />
      <path d="M41 138V172M32 146Q41 140 50 146" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* ears */}
      <circle cx="57" cy="52" r="18" fill="#2a2f4a" {...OUT} />
      <circle cx="143" cy="52" r="18" fill="#2a2f4a" {...OUT} />
      {/* head */}
      <circle cx="100" cy="92" r="52" fill="#fff" {...OUT} />
      <ellipse cx="77" cy="100" rx="14" ry="17" transform="rotate(-18 77 100)" fill="#2a2f4a" />
      <ellipse cx="123" cy="100" rx="14" ry="17" transform="rotate(18 123 100)" fill="#2a2f4a" />
      <circle cx="78" cy="99" r="9" fill="#fff" />
      <circle cx="122" cy="99" r="9" fill="#fff" />
      <Eye cx={78} cy={99} r={6.5} mood={mood} side="l" />
      <Eye cx={122} cy={99} r={6.5} mood={mood} side="r" />
      <ellipse cx="100" cy="113" rx="8" ry="5.5" fill="#2a2f4a" />
      <Mouth cx={100} cy={120} w={8} mood={mood} />
      <Blush cx={62} cy={118} />
      <Blush cx={138} cy={118} />
      {/* helmet */}
      <path d="M49 86Q46 34 100 32Q154 34 151 86Q126 68 100 70Q74 68 49 86Z" fill="#cfd9ea" {...OUT} />
      <path d="M100 34V70" stroke="#ffcf4a" strokeWidth="7" />
      <path d="M62 62Q80 46 100 46" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.8" />
    </g>
  )
}

export function FoxMage({ mood }: ArtProps) {
  return (
    <g>
      <Shadow />
      {/* tail */}
      <ellipse cx="162" cy="150" rx="17" ry="36" transform="rotate(25 162 150)" fill="#ff9f5a" {...OUT} />
      <ellipse cx="177" cy="118" rx="11" ry="14" transform="rotate(25 177 118)" fill="#fff" stroke={INK} strokeWidth="3" />
      {/* staff */}
      <rect x="44" y="92" width="7" height="110" rx="3.5" fill="#a56a3a" {...OUT} strokeWidth="3" />
      <circle cx="47" cy="86" r="13" fill="#7cf0ff" {...OUT} className="anim-wiggle" />
      <circle cx="43" cy="82" r="4" fill="#fff" />
      {/* robe */}
      <path d="M64 192Q60 138 100 130Q140 138 136 192Z" fill="#7b5cf0" {...OUT} />
      <path d="M64 184H136V196Q100 202 64 196Z" fill="#fff7e6" {...OUT} strokeWidth="3" />
      <path d="M86 134Q100 150 114 134" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="100" cy="158" r="4" fill="#ffd25e" stroke={INK} strokeWidth="2" />
      <circle cx="100" cy="172" r="4" fill="#ffd25e" stroke={INK} strokeWidth="2" />
      {/* hand */}
      <circle cx="54" cy="150" r="11" fill="#ff9f5a" {...OUT} />
      <circle cx="144" cy="156" r="11" fill="#ff9f5a" {...OUT} />
      {/* ears */}
      <path d="M52 70L44 20L90 46Z" fill="#ff9f5a" {...OUT} />
      <path d="M148 70L156 20L110 46Z" fill="#ff9f5a" {...OUT} />
      <path d="M57 58L53 34L74 46Z" fill="#fff7e6" />
      <path d="M143 58L147 34L126 46Z" fill="#fff7e6" />
      <path d="M44 20L50 40L60 31Z" fill="#6b3a1d" />
      <path d="M156 20L150 40L140 31Z" fill="#6b3a1d" />
      {/* head */}
      <ellipse cx="100" cy="92" rx="54" ry="45" fill="#ff9f5a" {...OUT} />
      <path d="M48 102Q62 128 100 124Q138 128 152 102Q130 96 100 112Q70 96 48 102Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <Eye cx={78} cy={92} r={8.5} mood={mood} side="l" />
      <Eye cx={122} cy={92} r={8.5} mood={mood} side="r" />
      <ellipse cx="100" cy="106" rx="6" ry="4.4" fill={INK} />
      <Mouth cx={100} cy={112} w={7} mood={mood} />
      <Blush cx={66} cy={108} rx={8} ry={5} />
      <Blush cx={134} cy={108} rx={8} ry={5} />
      {/* hat */}
      <ellipse cx="100" cy="56" rx="46" ry="10" fill="#5b3fd4" {...OUT} />
      <path d="M68 54Q86 34 104 8Q114 4 128 16Q116 20 120 34Q128 44 132 54Q100 48 68 54Z" fill="#7b5cf0" {...OUT} />
      <path d="M96 44L99 36L102 44L110 44L104 49L106 57L99 52L92 57L94 49L88 44Z" fill="#ffd25e" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </g>
  )
}

export function MiniRobot({ mood }: ArtProps) {
  const screen = '#7cf6ff'
  return (
    <g>
      <Shadow />
      {/* antenna */}
      <rect x="97" y="22" width="6" height="26" fill="#8aa3c7" stroke={INK} strokeWidth="3" />
      <circle cx="100" cy="18" r="9" fill="#ff6b7a" {...OUT} className="anim-wiggle" />
      {/* feet */}
      <rect x="68" y="178" width="30" height="22" rx="10" fill="#8aa3c7" {...OUT} />
      <rect x="102" y="178" width="30" height="22" rx="10" fill="#8aa3c7" {...OUT} />
      {/* arms */}
      <rect x="42" y="134" width="20" height="38" rx="10" fill="#5fe3d0" {...OUT} />
      <rect x="138" y="134" width="20" height="38" rx="10" fill="#5fe3d0" {...OUT} />
      <circle cx="52" cy="176" r="9" fill="#8aa3c7" {...OUT} />
      <circle cx="148" cy="176" r="9" fill="#8aa3c7" {...OUT} />
      {/* body */}
      <rect x="64" y="126" width="72" height="60" rx="18" fill="#e8f3ff" {...OUT} />
      <rect x="80" y="138" width="40" height="28" rx="9" fill={INK} />
      <circle cx="100" cy="152" r="8" fill="#5fe3d0" className="anim-wiggle" />
      <circle cx="100" cy="152" r="3.4" fill="#fff" />
      <circle cx="74" cy="178" r="2.6" fill="#8aa3c7" />
      <circle cx="126" cy="178" r="2.6" fill="#8aa3c7" />
      {/* head */}
      <circle cx="40" cy="88" r="10" fill="#5fe3d0" {...OUT} />
      <circle cx="160" cy="88" r="10" fill="#5fe3d0" {...OUT} />
      <rect x="44" y="44" width="112" height="86" rx="32" fill="#e8f3ff" {...OUT} />
      <rect x="56" y="57" width="88" height="60" rx="24" fill={INK} />
      <Eye cx={80} cy={84} r={9} mood={mood} side="l" color={screen} />
      <Eye cx={120} cy={84} r={9} mood={mood} side="r" color={screen} />
      <Mouth cx={100} cy={100} w={8} mood={mood} color={screen} />
      <ellipse cx="68" cy="100" rx="8" ry="4.5" fill="#ff7d93" opacity="0.55" />
      <ellipse cx="132" cy="100" rx="8" ry="4.5" fill="#ff7d93" opacity="0.55" />
      <path d="M64 66Q74 60 86 62" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.5" />
    </g>
  )
}
