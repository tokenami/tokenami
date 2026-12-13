import { css } from '@tokenami/css'
export function Butterfly() {
  return (
    <svg
      className="butterflyArt"
      style={css({
        '--grid-area': 'art',
        '--width': '100%',
        '--tablet_width': 'min(100%,31.25rem)',
        '--height': 'auto',
        '--overflow': 'visible',
        '--pointer-events': 'none',
        '--position': 'relative',
        '--z-index': -1,
      })}
      viewBox="720 149 624 624"
      width="624"
      height="624"
      aria-hidden="true"
    >
      <defs>
        <filter id="pulp" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".76"
            numOctaves="3"
            stitchTiles="stitch"
            seed="12"
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="2.7" intercept="-.85" />
            <feFuncG type="linear" slope="2.7" intercept="-.85" />
            <feFuncB type="linear" slope="2.7" intercept="-.85" />
            <feFuncA type="linear" slope="0" intercept="1" />
          </feComponentTransfer>
        </filter>
        <radialGradient id="g2" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">
          <stop offset="0.0" stopColor="#ff955a" stopOpacity=".24" />
          <stop offset="0.5" stopColor="#ff8346" stopOpacity=".095" />
          <stop offset="1.0" stopColor="#ff8d46" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g3" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">
          <stop offset="0.0" stopColor="#ff6a40" stopOpacity=".19" />
          <stop offset="1.0" stopColor="#ff6a40" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g4" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">
          <stop offset="0.0" stopColor="#070916" stopOpacity=".7" />
          <stop offset="1.0" stopColor="#070916" stopOpacity="0" />
        </radialGradient>
        <pattern
          id="waves"
          patternUnits="userSpaceOnUse"
          width="30"
          height="30"
          patternTransform="rotate(-25)"
        >
          <path d="M-3 15a3 3 0 0 1 6 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M-6 15a6 6 0 0 1 12 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M-9 15a9 9 0 0 1 18 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M-12 15a12 12 0 0 1 24 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M-15 15a15 15 0 0 1 30 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M27 15a3 3 0 0 1 6 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M24 15a6 6 0 0 1 12 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M21 15a9 9 0 0 1 18 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M18 15a12 12 0 0 1 24 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M15 15a15 15 0 0 1 30 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M12 30a3 3 0 0 1 6 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M9 30a6 6 0 0 1 12 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M6 30a9 9 0 0 1 18 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M3 30a12 12 0 0 1 24 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
          <path d="M0 30a15 15 0 0 1 30 0" stroke="#fff7d4" strokeWidth=".9" fill="none" />
        </pattern>
        <linearGradient id="g6" gradientUnits="userSpaceOnUse" x1="158" y1="209" x2="91" y2="1">
          <stop offset="0.0" stopColor="var(--wing-ff8653,#ff8653)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-ff4c2d,#ff4c2d)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-83182a,#83182a)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-210e21,#210e21)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g7" gradientUnits="userSpaceOnUse" x1="100" y1="130" x2="166" y2="76">
          <stop offset="0.0" stopColor="var(--wing-f34225,#f34225)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-fc6c3b,#fc6c3b)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ffbb6c,#ffbb6c)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g8" gradientUnits="userSpaceOnUse" x1="30" y1="111" x2="92" y2="78">
          <stop offset="0.0" stopColor="var(--wing-7d1526,#7d1526)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-c22e2b,#c22e2b)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ff532b,#ff532b)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g9" gradientUnits="userSpaceOnUse" x1="156" y1="20" x2="120" y2="114">
          <stop offset="0.0" stopColor="var(--wing-34102a,#34102a)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-8a1225,#8a1225)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ff5732,#ff5732)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g10" gradientUnits="userSpaceOnUse" x1="143" y1="114" x2="177" y2="44">
          <stop offset="0.0" stopColor="var(--wing-ff7746,#ff7746)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-bd281a,#bd281a)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-3a1021,#3a1021)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g11" gradientUnits="userSpaceOnUse" x1="183" y1="127" x2="207" y2="165">
          <stop offset="0.0" stopColor="var(--wing-ffe9be,#ffe9be)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-f4a573,#f4a573)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-bd4746,#bd4746)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g12" gradientUnits="userSpaceOnUse" x1="78" y1="170" x2="99" y2="215">
          <stop offset="0.0" stopColor="var(--wing-ffb084,#ffb084)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-fff1cc,#fff1cc)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g13" gradientUnits="userSpaceOnUse" x1="191" y1="54" x2="167" y2="-176">
          <stop offset="0.0" stopColor="var(--wing-751426,#751426)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-f33922,#f33922)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-ff7643,#ff7643)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-ffb868,#ffb868)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g14" gradientUnits="userSpaceOnUse" x1="66" y1="-141" x2="135" y2="-58">
          <stop offset="0.0" stopColor="var(--wing-fff6db,#fff6db)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-ffdc9b,#ffdc9b)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-fb8660,#fb8660)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-d42b22,#d42b22)" stopOpacity="1" />
        </linearGradient>
        <linearGradient
          id="g15"
          gradientUnits="userSpaceOnUse"
          x1="147"
          y1="-144"
          x2="180"
          y2="-93"
        >
          <stop offset="0.0" stopColor="var(--wing-ff8857,#ff8857)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-fc3f25,#fc3f25)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-a10f26,#a10f26)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g16" gradientUnits="userSpaceOnUse" x1="112" y1="-88" x2="159" y2="2">
          <stop offset="0.0" stopColor="var(--wing-ffbd78,#ffbd78)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-ff6737,#ff6737)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-fa3b22,#fa3b22)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-b62025,#b62025)" stopOpacity="1" />
        </linearGradient>
        <linearGradient
          id="g17"
          gradientUnits="userSpaceOnUse"
          x1="160"
          y1="-127"
          x2="181"
          y2="-97"
        >
          <stop offset="0.0" stopColor="var(--wing-fff3cb,#fff3cb)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-ffab67,#ffab67)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-f25932,#f25932)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g18" gradientUnits="userSpaceOnUse" x1="128" y1="-3" x2="143" y2="57">
          <stop offset="0.0" stopColor="var(--wing-f64625,#f64625)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-b91d25,#b91d25)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-5b122a,#5b122a)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g19" gradientUnits="userSpaceOnUse" x1="133" y1="-8" x2="137" y2="33">
          <stop offset="0.0" stopColor="var(--wing-ff9865,#ff9865)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-ff4f29,#ff4f29)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-e82524,#e82524)" stopOpacity="1" />
        </linearGradient>
        <linearGradient
          id="g20"
          gradientUnits="userSpaceOnUse"
          x1="244"
          y1="-157"
          x2="284"
          y2="-62"
        >
          <stop offset="0.0" stopColor="var(--wing-ffefc4,#ffefc4)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-fff3da,#fff3da)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-edb782,#edb782)" stopOpacity="1" />
        </linearGradient>
        <linearGradient
          id="g21"
          gradientUnits="userSpaceOnUse"
          x1="218"
          y1="-129"
          x2="242"
          y2="-115"
        >
          <stop offset="0.0" stopColor="var(--wing-e78249,#e78249)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ffce8d,#ffce8d)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g22" gradientUnits="userSpaceOnUse" x1="259" y1="-37" x2="232" y2="16">
          <stop offset="0.0" stopColor="var(--wing-fff1c5,#fff1c5)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-eed2ac,#eed2ac)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-c96c53,#c96c53)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g23" gradientUnits="userSpaceOnUse" x1="16" y1="-69" x2="45" y2="-61">
          <stop offset="0.0" stopColor="var(--wing-fee4a7,#fee4a7)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-e54423,#e54423)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-701426,#701426)" stopOpacity="1" />
        </linearGradient>
        <clipPath id="paper24">
          <path d="M0 32L51 -136L273 -214L291 -42L195 83L207 75L218 142L132 216L47 176Z" />
        </clipPath>
        <linearGradient id="g25" gradientUnits="userSpaceOnUse" x1="158" y1="209" x2="91" y2="1">
          <stop offset="0.0" stopColor="var(--wing-ff8653,#ff8653)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-ff4c2d,#ff4c2d)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-83182a,#83182a)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-210e21,#210e21)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g26" gradientUnits="userSpaceOnUse" x1="100" y1="130" x2="166" y2="76">
          <stop offset="0.0" stopColor="var(--wing-f34225,#f34225)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-fc6c3b,#fc6c3b)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ffbb6c,#ffbb6c)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g27" gradientUnits="userSpaceOnUse" x1="30" y1="111" x2="92" y2="78">
          <stop offset="0.0" stopColor="var(--wing-7d1526,#7d1526)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-c22e2b,#c22e2b)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ff532b,#ff532b)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g28" gradientUnits="userSpaceOnUse" x1="156" y1="20" x2="120" y2="114">
          <stop offset="0.0" stopColor="var(--wing-34102a,#34102a)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-8a1225,#8a1225)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ff5732,#ff5732)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g29" gradientUnits="userSpaceOnUse" x1="143" y1="114" x2="177" y2="44">
          <stop offset="0.0" stopColor="var(--wing-ff7746,#ff7746)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-bd281a,#bd281a)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-3a1021,#3a1021)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g30" gradientUnits="userSpaceOnUse" x1="183" y1="127" x2="207" y2="165">
          <stop offset="0.0" stopColor="var(--wing-ffe9be,#ffe9be)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-f4a573,#f4a573)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-bd4746,#bd4746)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g31" gradientUnits="userSpaceOnUse" x1="78" y1="170" x2="99" y2="215">
          <stop offset="0.0" stopColor="var(--wing-ffb084,#ffb084)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-fff1cc,#fff1cc)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g32" gradientUnits="userSpaceOnUse" x1="191" y1="54" x2="167" y2="-176">
          <stop offset="0.0" stopColor="var(--wing-751426,#751426)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-f33922,#f33922)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-ff7643,#ff7643)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-ffb868,#ffb868)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g33" gradientUnits="userSpaceOnUse" x1="66" y1="-141" x2="135" y2="-58">
          <stop offset="0.0" stopColor="var(--wing-fff6db,#fff6db)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-ffdc9b,#ffdc9b)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-fb8660,#fb8660)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-d42b22,#d42b22)" stopOpacity="1" />
        </linearGradient>
        <linearGradient
          id="g34"
          gradientUnits="userSpaceOnUse"
          x1="147"
          y1="-144"
          x2="180"
          y2="-93"
        >
          <stop offset="0.0" stopColor="var(--wing-ff8857,#ff8857)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-fc3f25,#fc3f25)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-a10f26,#a10f26)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g35" gradientUnits="userSpaceOnUse" x1="112" y1="-88" x2="159" y2="2">
          <stop offset="0.0" stopColor="var(--wing-ffbd78,#ffbd78)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-ff6737,#ff6737)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-fa3b22,#fa3b22)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-b62025,#b62025)" stopOpacity="1" />
        </linearGradient>
        <linearGradient
          id="g36"
          gradientUnits="userSpaceOnUse"
          x1="160"
          y1="-127"
          x2="181"
          y2="-97"
        >
          <stop offset="0.0" stopColor="var(--wing-fff3cb,#fff3cb)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-ffab67,#ffab67)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-f25932,#f25932)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g37" gradientUnits="userSpaceOnUse" x1="128" y1="-3" x2="143" y2="57">
          <stop offset="0.0" stopColor="var(--wing-f64625,#f64625)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-b91d25,#b91d25)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-5b122a,#5b122a)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g38" gradientUnits="userSpaceOnUse" x1="133" y1="-8" x2="137" y2="33">
          <stop offset="0.0" stopColor="var(--wing-ff9865,#ff9865)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-ff4f29,#ff4f29)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-e82524,#e82524)" stopOpacity="1" />
        </linearGradient>
        <linearGradient
          id="g39"
          gradientUnits="userSpaceOnUse"
          x1="244"
          y1="-157"
          x2="284"
          y2="-62"
        >
          <stop offset="0.0" stopColor="var(--wing-ffefc4,#ffefc4)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-fff3da,#fff3da)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-edb782,#edb782)" stopOpacity="1" />
        </linearGradient>
        <linearGradient
          id="g40"
          gradientUnits="userSpaceOnUse"
          x1="218"
          y1="-129"
          x2="242"
          y2="-115"
        >
          <stop offset="0.0" stopColor="var(--wing-e78249,#e78249)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ffce8d,#ffce8d)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g41" gradientUnits="userSpaceOnUse" x1="259" y1="-37" x2="232" y2="16">
          <stop offset="0.0" stopColor="var(--wing-fff1c5,#fff1c5)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-eed2ac,#eed2ac)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-c96c53,#c96c53)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g42" gradientUnits="userSpaceOnUse" x1="16" y1="-69" x2="45" y2="-61">
          <stop offset="0.0" stopColor="var(--wing-fee4a7,#fee4a7)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-e54423,#e54423)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-701426,#701426)" stopOpacity="1" />
        </linearGradient>
        <clipPath id="paper43">
          <path d="M0 32L51 -136L273 -214L291 -42L195 83L207 75L218 142L132 216L47 176Z" />
        </clipPath>
        <linearGradient id="g44" gradientUnits="userSpaceOnUse" x1="-15" y1="3" x2="15" y2="2">
          <stop offset="0.0" stopColor="var(--wing-ffb259,#ffb259)" stopOpacity="1" />
          <stop
            offset="0.3333333333333333"
            stopColor="var(--wing-a52423,#a52423)"
            stopOpacity="1"
          />
          <stop
            offset="0.6666666666666666"
            stopColor="var(--wing-36101a,#36101a)"
            stopOpacity="1"
          />
          <stop offset="1.0" stopColor="var(--wing-ee4a25,#ee4a25)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g45" gradientUnits="userSpaceOnUse" x1="-13" y1="27" x2="0" y2="27">
          <stop offset="0.0" stopColor="var(--wing-ffab60,#ffab60)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-fe5b34,#fe5b34)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-ef3523,#ef3523)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="g46" gradientUnits="userSpaceOnUse" x1="-11" y1="-41" x2="9" y2="-14">
          <stop offset="0.0" stopColor="var(--wing-fff0c9,#fff0c9)" stopOpacity="1" />
          <stop offset="0.5" stopColor="var(--wing-ffac5f,#ffac5f)" stopOpacity="1" />
          <stop offset="1.0" stopColor="var(--wing-f24625,#f24625)" stopOpacity="1" />
        </linearGradient>
      </defs>
      <ellipse transform="translate(1053 437) scale(568 493)" rx="1" ry="1" fill="url(#g2)" />
      <ellipse transform="translate(1065 461) scale(385 322)" rx="1" ry="1" fill="url(#g3)" />
      <g id="artScene">
        <g id="Pattern">
          <circle
            cx="1051"
            cy="461"
            r="278"
            stroke="#efc298"
            strokeWidth=".9"
            opacity="0.22"
            fill="none"
          />
          <circle
            cx="1051"
            cy="461"
            r="286"
            stroke="#efc298"
            strokeWidth=".9"
            opacity="0.07"
            fill="none"
          />
          <circle
            cx="1051"
            cy="461"
            r="210"
            stroke="#efc298"
            strokeWidth=".9"
            opacity="0.2"
            fill="none"
          />
          <path
            d="M1324.0 461.0h10m-5 -5v10"
            stroke="#f9cdab"
            opacity="0.8"
            fill="none"
            strokeWidth="1"
          />
          <circle cx="1319.527379708361" cy="532.9516945385008" r="1.2" fill="#d09d7d" />
          <circle cx="1291.755062252074" cy="600.0" r="1.2" fill="#d09d7d" />
          <path
            d="M1242.5756851698602 657.5756851698602h10m-5 -5v10"
            stroke="#f9cdab"
            opacity="0.8"
            fill="none"
            strokeWidth="1"
          />
          <circle cx="1190.0" cy="701.7550622520739" r="1.2" fill="#d09d7d" />
          <circle cx="1122.9516945385008" cy="729.527379708361" r="1.2" fill="#d09d7d" />
          <path
            d="M1046.0 739.0h10m-5 -5v10"
            stroke="#f9cdab"
            opacity="0.8"
            fill="none"
            strokeWidth="1"
          />
          <circle cx="979.0483054614992" cy="729.527379708361" r="1.2" fill="#d09d7d" />
          <circle cx="912.0" cy="701.7550622520739" r="1.2" fill="#d09d7d" />
          <path
            d="M849.4243148301398 657.5756851698602h10m-5 -5v10"
            stroke="#f9cdab"
            opacity="0.8"
            fill="none"
            strokeWidth="1"
          />
          <circle cx="810.2449377479261" cy="600.0" r="1.2" fill="#d09d7d" />
          <circle cx="782.472620291639" cy="532.9516945385009" r="1.2" fill="#d09d7d" />
          <path
            d="M768.0 461.00000000000006h10m-5 -5v10"
            stroke="#f9cdab"
            opacity="0.8"
            fill="none"
            strokeWidth="1"
          />
          <circle cx="782.472620291639" cy="389.04830546149924" r="1.2" fill="#d09d7d" />
          <circle cx="810.2449377479261" cy="322.0" r="1.2" fill="#d09d7d" />
          <path
            d="M849.4243148301398 264.4243148301398h10m-5 -5v10"
            stroke="#f9cdab"
            opacity="0.8"
            fill="none"
            strokeWidth="1"
          />
          <circle cx="911.9999999999999" cy="220.24493774792614" r="1.2" fill="#d09d7d" />
          <circle cx="979.0483054614992" cy="192.47262029163903" r="1.2" fill="#d09d7d" />
          <path
            d="M1046.0 183.0h10m-5 -5v10"
            stroke="#f9cdab"
            opacity="0.8"
            fill="none"
            strokeWidth="1"
          />
          <circle cx="1122.9516945385008" cy="192.47262029163898" r="1.2" fill="#d09d7d" />
          <circle cx="1190.0" cy="220.24493774792606" r="1.2" fill="#d09d7d" />
          <path
            d="M1242.5756851698602 264.42431483013974h10m-5 -5v10"
            stroke="#f9cdab"
            opacity="0.8"
            fill="none"
            strokeWidth="1"
          />
          <circle cx="1291.755062252074" cy="321.9999999999999" r="1.2" fill="#d09d7d" />
          <circle cx="1319.527379708361" cy="389.04830546149924" r="1.2" fill="#d09d7d" />
          <path
            d="M1051 152V770 M738 461H1362 M807 217L1295 705 M807 705L1295 217"
            stroke="#d4a480"
            opacity="0.23"
            fill="none"
            strokeWidth="0.95"
            strokeDasharray="3 6"
          />
        </g>
        <ellipse transform="translate(1056 705) scale(242 56)" rx="1" ry="1" fill="url(#g4)" />
        <g id="Butterfly" transform="translate(1051 461) rotate(-16) scale(.97)">
          <g transform="scale(-1.02 .98) skewX(-3)">
            <path d="M0 -14L181 22L218 142L132 216L47 176Z" fill="url(#g6)" />
            <path d="M0 -14L218 142L132 216Z" fill="url(#g7)" />
            <path d="M0 -14L132 216L47 176Z" fill="url(#g8)" />
            <path d="M0 -14L181 22L218 142Z" fill="url(#g9)" />
            <path d="M0 -14L218 142L196 71Z" fill="url(#g10)" />
            <path d="M132 216L186 119L218 142Z" fill="url(#g11)" />
            <path d="M132 216L105 169L47 176Z" fill="url(#g12)" />
            <path
              d="M47 176L132 216L218 142L0 -14L132 216"
              stroke="#ffe7bf"
              opacity="0.7"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 -14L196 71"
              stroke="#ffe7bf"
              opacity="0.38"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M0 32L51 -136L273 -214L291 -42L195 83Z" fill="url(#g13)" />
            <path d="M0 32L51 -136L273 -214Z" fill="url(#g14)" />
            <path d="M0 32L112 -119L273 -214Z" fill="url(#g15)" />
            <path d="M0 32L273 -214L291 -42Z" fill="url(#g16)" />
            <path d="M0 32L273 -214L278 -158Z" fill="url(#g17)" />
            <path d="M0 32L291 -42L195 83Z" fill="url(#g18)" />
            <path d="M0 32L291 -42L234 31Z" fill="url(#g19)" />
            <path d="M273 -214L291 -42L200 -81Z" fill="url(#g20)" />
            <path d="M273 -214L226 -97L200 -81Z" fill="url(#g21)" />
            <path d="M291 -42L234 31L194 -18Z" fill="url(#g22)" />
            <path
              d="M0 32L51 -136L273 -214L291 -42L195 83"
              stroke="#ffe7bf"
              opacity="0.94"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M273 -214L0 32L291 -42"
              stroke="#ffe7bf"
              opacity="0.84"
              fill="none"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 32L234 31"
              stroke="#ffe7bf"
              opacity="0.4"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M200 -81L291 -42L194 -18"
              stroke="#ffe7bf"
              opacity="0.54"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 32L112 -119L273 -214Z M24 39L132 216L47 176Z"
              fill="url(#waves)"
              opacity=".24"
            />
            <path d="M0 32L51 -136L26 -33L0 84Z" fill="url(#g23)" />
            <path
              d="M0 32L51 -136"
              stroke="#ffe7bf"
              opacity="0.66"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <g clipPath="url(#paper24)">
              <rect
                x="-1"
                y="-215"
                width="294"
                height="432"
                filter="url(#pulp)"
                opacity=".081"
                className="grain"
              />
            </g>
          </g>
          <g transform="scale(.94 1.04) skewY(-4)">
            <path d="M0 -14L181 22L218 142L132 216L47 176Z" fill="url(#g25)" />
            <path d="M0 -14L218 142L132 216Z" fill="url(#g26)" />
            <path d="M0 -14L132 216L47 176Z" fill="url(#g27)" />
            <path d="M0 -14L181 22L218 142Z" fill="url(#g28)" />
            <path d="M0 -14L218 142L196 71Z" fill="url(#g29)" />
            <path d="M132 216L186 119L218 142Z" fill="url(#g30)" />
            <path d="M132 216L105 169L47 176Z" fill="url(#g31)" />
            <path
              d="M47 176L132 216L218 142L0 -14L132 216"
              stroke="#ffe7bf"
              opacity="0.7"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 -14L196 71"
              stroke="#ffe7bf"
              opacity="0.38"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M0 32L51 -136L273 -214L291 -42L195 83Z" fill="url(#g32)" />
            <path d="M0 32L51 -136L273 -214Z" fill="url(#g33)" />
            <path d="M0 32L112 -119L273 -214Z" fill="url(#g34)" />
            <path d="M0 32L273 -214L291 -42Z" fill="url(#g35)" />
            <path d="M0 32L273 -214L278 -158Z" fill="url(#g36)" />
            <path d="M0 32L291 -42L195 83Z" fill="url(#g37)" />
            <path d="M0 32L291 -42L234 31Z" fill="url(#g38)" />
            <path d="M273 -214L291 -42L200 -81Z" fill="url(#g39)" />
            <path d="M273 -214L226 -97L200 -81Z" fill="url(#g40)" />
            <path d="M291 -42L234 31L194 -18Z" fill="url(#g41)" />
            <path
              d="M0 32L51 -136L273 -214L291 -42L195 83"
              stroke="#ffe7bf"
              opacity="0.94"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M273 -214L0 32L291 -42"
              stroke="#ffe7bf"
              opacity="0.84"
              fill="none"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 32L234 31"
              stroke="#ffe7bf"
              opacity="0.4"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M200 -81L291 -42L194 -18"
              stroke="#ffe7bf"
              opacity="0.54"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 32L112 -119L273 -214Z M24 39L132 216L47 176Z"
              fill="url(#waves)"
              opacity=".24"
            />
            <path d="M0 32L51 -136L26 -33L0 84Z" fill="url(#g42)" />
            <path
              d="M0 32L51 -136"
              stroke="#ffe7bf"
              opacity="0.66"
              fill="none"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <g clipPath="url(#paper43)">
              <rect
                x="-1"
                y="-215"
                width="294"
                height="432"
                filter="url(#pulp)"
                opacity=".081"
                className="grain"
              />
            </g>
          </g>
          <path d="M0 -50Q-12 -105 -43 -124Q-10 -108 2 -50Z" fill="#ffcb92" />
          <path d="M1 -47Q6 -108 28 -137Q9 -107 3 -44Z" fill="#ffcc97" />
          <circle cx="-43" cy="-124" r="2.6" fill="#ffcd99" />
          <circle cx="28" cy="-137" r="2.6" fill="#ffcd99" />
          <path d="M-15 -25L0 -55L15 -25L0 125Z" fill="url(#g44)" />
          <path d="M-15 -25L0 -4L0 125Z" fill="url(#g45)" />
          <path d="M-15 -25L0 -55L15 -25L0 -4Z" fill="url(#g46)" />
          <path
            d="M0 -55V-4L-15 -25"
            stroke="#ffe7bf"
            opacity="0.65"
            fill="none"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </svg>
  )
}
