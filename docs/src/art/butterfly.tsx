'use client';
import { useState } from 'react';
import { InkContext } from '@/components/hero';
import { useRequiredContext } from '@/components/use-required-context';
import { color, css, type TokenValue } from '@/css';

const mono = 'var(--font_mono)' satisfies TokenValue<'font'>;

export function Butterfly() {
  const { ink: hoverInk } = useRequiredContext(InkContext);
  const [hovered, setHovered] = useState(false);
  const ink = hovered ? hoverInk : 'coral';
  const [artworkCn, artworkSx] = artwork();
  const [trailCn, trailSx] = trail();
  const [captionCn, captionSx] = caption();
  const [pointerCn, pointerSx] = pointer();
  const [touchCn, touchSx] = touch();
  const [sharedCn, sharedSx] = shared();

  return (
    <svg
      data-butterfly=""
      onContextMenu={(event) => event.preventDefault()}
      className={artworkCn}
      style={artworkSx}
      viewBox="720 149 624 624"
      width="624"
      height="624"
      role="presentation"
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
          <stop offset="0.0" stopColor={pigments['ff8653'][ink]} />
          <stop offset="0.3333333333333333" stopColor={pigments['ff4c2d'][ink]} />
          <stop offset="0.6666666666666666" stopColor={pigments['83182a'][ink]} />
          <stop offset="1.0" stopColor={pigments['210e21'][ink]} />
        </linearGradient>
        <linearGradient id="g7" gradientUnits="userSpaceOnUse" x1="100" y1="130" x2="166" y2="76">
          <stop offset="0.0" stopColor={pigments['f34225'][ink]} />
          <stop offset="0.5" stopColor={pigments['fc6c3b'][ink]} />
          <stop offset="1.0" stopColor={pigments['ffbb6c'][ink]} />
        </linearGradient>
        <linearGradient id="g8" gradientUnits="userSpaceOnUse" x1="30" y1="111" x2="92" y2="78">
          <stop offset="0.0" stopColor={pigments['7d1526'][ink]} />
          <stop offset="0.5" stopColor={pigments['c22e2b'][ink]} />
          <stop offset="1.0" stopColor={pigments['ff532b'][ink]} />
        </linearGradient>
        <linearGradient id="g9" gradientUnits="userSpaceOnUse" x1="156" y1="20" x2="120" y2="114">
          <stop offset="0.0" stopColor={pigments['34102a'][ink]} />
          <stop offset="0.5" stopColor={pigments['8a1225'][ink]} />
          <stop offset="1.0" stopColor={pigments['ff5732'][ink]} />
        </linearGradient>
        <linearGradient id="g10" gradientUnits="userSpaceOnUse" x1="143" y1="114" x2="177" y2="44">
          <stop offset="0.0" stopColor={pigments['ff7746'][ink]} />
          <stop offset="0.5" stopColor={pigments['bd281a'][ink]} />
          <stop offset="1.0" stopColor={pigments['3a1021'][ink]} />
        </linearGradient>
        <linearGradient id="g11" gradientUnits="userSpaceOnUse" x1="183" y1="127" x2="207" y2="165">
          <stop offset="0.0" stopColor={pigments['ffe9be'][ink]} />
          <stop offset="0.5" stopColor={pigments['f4a573'][ink]} />
          <stop offset="1.0" stopColor={pigments['bd4746'][ink]} />
        </linearGradient>
        <linearGradient id="g12" gradientUnits="userSpaceOnUse" x1="78" y1="170" x2="99" y2="215">
          <stop offset="0.0" stopColor={pigments['ffb084'][ink]} />
          <stop offset="1.0" stopColor={pigments['fff1cc'][ink]} />
        </linearGradient>
        <linearGradient id="g13" gradientUnits="userSpaceOnUse" x1="191" y1="54" x2="167" y2="-176">
          <stop offset="0.0" stopColor={pigments['751426'][ink]} />
          <stop offset="0.3333333333333333" stopColor={pigments['f33922'][ink]} />
          <stop offset="0.6666666666666666" stopColor={pigments['ff7643'][ink]} />
          <stop offset="1.0" stopColor={pigments['ffb868'][ink]} />
        </linearGradient>
        <linearGradient id="g14" gradientUnits="userSpaceOnUse" x1="66" y1="-141" x2="135" y2="-58">
          <stop offset="0.0" stopColor={pigments['fff6db'][ink]} />
          <stop offset="0.3333333333333333" stopColor={pigments['ffdc9b'][ink]} />
          <stop offset="0.6666666666666666" stopColor={pigments['fb8660'][ink]} />
          <stop offset="1.0" stopColor={pigments['d42b22'][ink]} />
        </linearGradient>
        <linearGradient
          id="g15"
          gradientUnits="userSpaceOnUse"
          x1="147"
          y1="-144"
          x2="180"
          y2="-93"
        >
          <stop offset="0.0" stopColor={pigments['ff8857'][ink]} />
          <stop offset="0.5" stopColor={pigments['fc3f25'][ink]} />
          <stop offset="1.0" stopColor={pigments['a10f26'][ink]} />
        </linearGradient>
        <linearGradient id="g16" gradientUnits="userSpaceOnUse" x1="112" y1="-88" x2="159" y2="2">
          <stop offset="0.0" stopColor={pigments['ffbd78'][ink]} />
          <stop offset="0.3333333333333333" stopColor={pigments['ff6737'][ink]} />
          <stop offset="0.6666666666666666" stopColor={pigments['fa3b22'][ink]} />
          <stop offset="1.0" stopColor={pigments['b62025'][ink]} />
        </linearGradient>
        <linearGradient
          id="g17"
          gradientUnits="userSpaceOnUse"
          x1="160"
          y1="-127"
          x2="181"
          y2="-97"
        >
          <stop offset="0.0" stopColor={pigments['fff3cb'][ink]} />
          <stop offset="0.5" stopColor={pigments['ffab67'][ink]} />
          <stop offset="1.0" stopColor={pigments['f25932'][ink]} />
        </linearGradient>
        <linearGradient id="g18" gradientUnits="userSpaceOnUse" x1="128" y1="-3" x2="143" y2="57">
          <stop offset="0.0" stopColor={pigments['f64625'][ink]} />
          <stop offset="0.5" stopColor={pigments['b91d25'][ink]} />
          <stop offset="1.0" stopColor={pigments['5b122a'][ink]} />
        </linearGradient>
        <linearGradient id="g19" gradientUnits="userSpaceOnUse" x1="133" y1="-8" x2="137" y2="33">
          <stop offset="0.0" stopColor={pigments['ff9865'][ink]} />
          <stop offset="0.5" stopColor={pigments['ff4f29'][ink]} />
          <stop offset="1.0" stopColor={pigments['e82524'][ink]} />
        </linearGradient>
        <linearGradient
          id="g20"
          gradientUnits="userSpaceOnUse"
          x1="244"
          y1="-157"
          x2="284"
          y2="-62"
        >
          <stop offset="0.0" stopColor={pigments['ffefc4'][ink]} />
          <stop offset="0.5" stopColor={pigments['fff3da'][ink]} />
          <stop offset="1.0" stopColor={pigments['edb782'][ink]} />
        </linearGradient>
        <linearGradient
          id="g21"
          gradientUnits="userSpaceOnUse"
          x1="218"
          y1="-129"
          x2="242"
          y2="-115"
        >
          <stop offset="0.0" stopColor={pigments['e78249'][ink]} />
          <stop offset="1.0" stopColor={pigments['ffce8d'][ink]} />
        </linearGradient>
        <linearGradient id="g22" gradientUnits="userSpaceOnUse" x1="259" y1="-37" x2="232" y2="16">
          <stop offset="0.0" stopColor={pigments['fff1c5'][ink]} />
          <stop offset="0.5" stopColor={pigments['eed2ac'][ink]} />
          <stop offset="1.0" stopColor={pigments['c96c53'][ink]} />
        </linearGradient>
        <linearGradient id="g23" gradientUnits="userSpaceOnUse" x1="16" y1="-69" x2="45" y2="-61">
          <stop offset="0.0" stopColor={pigments['fee4a7'][ink]} />
          <stop offset="0.5" stopColor={pigments['e54423'][ink]} />
          <stop offset="1.0" stopColor={pigments['701426'][ink]} />
        </linearGradient>
        <clipPath id="paper24">
          <path d="M0 32L51 -136L273 -214L291 -42L195 83L207 75L218 142L132 216L47 176Z" />
        </clipPath>
        <g id="butterfly-wing">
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
              className={sharedCn}
              style={sharedSx}
              x="-1"
              y="-215"
              width="294"
              height="432"
              filter="url(#pulp)"
              opacity=".081"
            />
          </g>
        </g>
        <linearGradient id="g44" gradientUnits="userSpaceOnUse" x1="-15" y1="3" x2="15" y2="2">
          <stop offset="0.0" stopColor={pigments['ffb259'][ink]} />
          <stop offset="0.3333333333333333" stopColor={pigments['a52423'][ink]} />
          <stop offset="0.6666666666666666" stopColor={pigments['36101a'][ink]} />
          <stop offset="1.0" stopColor={pigments['ee4a25'][ink]} />
        </linearGradient>
        <linearGradient id="g45" gradientUnits="userSpaceOnUse" x1="-13" y1="27" x2="0" y2="27">
          <stop offset="0.0" stopColor={pigments['ffab60'][ink]} />
          <stop offset="0.5" stopColor={pigments['fe5b34'][ink]} />
          <stop offset="1.0" stopColor={pigments['ef3523'][ink]} />
        </linearGradient>
        <linearGradient id="g46" gradientUnits="userSpaceOnUse" x1="-11" y1="-41" x2="9" y2="-14">
          <stop offset="0.0" stopColor={pigments['fff0c9'][ink]} />
          <stop offset="0.5" stopColor={pigments['ffac5f'][ink]} />
          <stop offset="1.0" stopColor={pigments['f24625'][ink]} />
        </linearGradient>
      </defs>
      <ellipse transform="translate(1053 437) scale(568 493)" rx="1" ry="1" fill="url(#g2)" />
      <ellipse transform="translate(1065 461) scale(385 322)" rx="1" ry="1" fill="url(#g3)" />
      <g className={trailCn} style={trailSx} aria-hidden="true">
        <path
          id="flight-trail"
          d="M320 458C447 552 613 431 547 402C482 375 471 621 804 492"
          stroke={color.peach}
          strokeLinecap="round"
          strokeDasharray="6 10"
          strokeWidth="1.6"
          fill="none"
          opacity=".72"
        />
        <text dy="38" fill={color.peach} fontSize="25" fontFamily={mono}>
          <textPath href="#flight-trail" startOffset="79%" textAnchor="middle">
            <tspan className={pointerCn} style={pointerSx}>
              Hover my wings
            </tspan>
            <tspan className={touchCn} style={touchSx}>
              Press &amp; hold
            </tspan>
          </textPath>
        </text>
      </g>
      <g className={captionCn} style={captionSx} aria-hidden="true">
        <path id="wing-caption" d="M719 537Q770 722 953 752" fill="none" />
        <text fill={color.peach} fontSize="29" fontFamily={mono}>
          <textPath href="#wing-caption" startOffset="57%" textAnchor="middle">
            <tspan className={pointerCn} style={pointerSx}>
              Hover my wings
            </tspan>
            <tspan className={touchCn} style={touchSx}>
              Press &amp; hold
            </tspan>
          </textPath>
        </text>
      </g>
      <g>
        <ellipse transform="translate(1056 705) scale(242 56)" rx="1" ry="1" fill="url(#g4)" />
        <g
          transform="translate(1051 461) rotate(-16) scale(.97)"
          role="img"
          aria-label={`Origami butterfly. Hover or hold to preview ${hoverInk}.`}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onPointerCancel={() => setHovered(false)}
        >
          <use href="#butterfly-wing" transform="scale(-1.02 .98) skewX(-3)" />
          <use href="#butterfly-wing" transform="scale(.94 1.04) skewY(-4)" />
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
  );
}

const artwork = css.compose({
  '--user-select': 'none',
  '--motion-safe_stops_transition': 'stop-color .3s',
  '--width': 'var(--size_butterfly)',
  '--phone_width': 'var(--size_butterfly-phone)',
  '--margin-block': '2rem 0',
  '--phone_margin-top': 6,
  '--height': 'auto',
  '--overflow': 'visible',
  '--position': 'relative',
});

const trail = css.compose({ '--tablet_display': 'none' });
const caption = css.compose({ '--display': 'none', '--tablet_display': 'inline' });
const pointer = css.compose({ '--touch_display': 'none' });
const touch = css.compose({ '--display': 'none', '--touch_display': 'inline' });

const shared = css.compose({ '--mix-blend-mode': 'overlay' });

const pigments = {
  ff8653: { coral: '#ff8653', amber: '#ffc753', mint: '#7cd6cf', iris: '#6763ef' },
  ff4c2d: { coral: '#ff4c2d', amber: '#ffaa2d', mint: '#5fcdbc', iris: '#414aeb' },
  '83182a': { coral: '#83182a', amber: '#834618', mint: '#326957', iris: '#223579' },
  '210e21': { coral: '#210e21', amber: '#210e0e', mint: '#131c15', iris: '#101a1f' },
  f34225: { coral: '#f34225', amber: '#f39f25', mint: '#56c2b1', iris: '#3942df' },
  fc6c3b: { coral: '#fc6c3b', amber: '#fcb93b', mint: '#69cec4', iris: '#4e4dea' },
  ffbb6c: { coral: '#ffbb6c', amber: '#ffbb6c', mint: '#ffbb6c', iris: '#ffbb6c' },
  '7d1526': { coral: '#7d1526', amber: '#7d4215', mint: '#2e6453', iris: '#1f3173' },
  c22e2b: { coral: '#c22e2b', amber: '#c27b2b', mint: '#4f9e8c', iris: '#3948b4' },
  ff532b: { coral: '#ff532b', amber: '#ffae2b', mint: '#5eccbd', iris: '#3f45eb' },
  '34102a': { coral: '#34102a', amber: '#341510', mint: '#192b20', iris: '#132231' },
  '8a1225': { coral: '#8a1225', amber: '#8a4612', mint: '#2f6d59', iris: '#1d337f' },
  ff5732: { coral: '#ff5732', amber: '#ffb032', mint: '#63cebf', iris: '#454cec' },
  ff7746: { coral: '#ff7746', amber: '#ffc046', mint: '#72d3ca', iris: '#5958ed' },
  bd281a: { coral: '#bd281a', amber: '#bd761a', mint: '#419686', iris: '#2935ae' },
  '3a1021': { coral: '#3a1021', amber: '#3a1d10', mint: '#1a3026', iris: '#142036' },
  ffe9be: { coral: '#ffe9be', amber: '#ffe9be', mint: '#ffe9be', iris: '#ffe9be' },
  f4a573: { coral: '#f4a573', amber: '#f4d073', mint: '#92d5d3', iris: '#877fe8' },
  bd4746: { coral: '#bd4746', amber: '#bd8446', mint: '#63a092', iris: '#515eb2' },
  ffb084: { coral: '#ffb084', amber: '#ffdb84', mint: '#a2e1df', iris: '#9590f3' },
  fff1cc: { coral: '#fff1cc', amber: '#fff1cc', mint: '#fff1cc', iris: '#fff1cc' },
  '751426': { coral: '#751426', amber: '#753d14', mint: '#2b5e4d', iris: '#1d2f6c' },
  f33922: { coral: '#f33922', amber: '#f39a22', mint: '#54c1ae', iris: '#3643df' },
  ff7643: { coral: '#ff7643', amber: '#ffbf43', mint: '#70d2c9', iris: '#5655ed' },
  ffb868: { coral: '#ffb868', amber: '#ffe068', mint: '#8cd7db', iris: '#8876f1' },
  fff6db: { coral: '#fff6db', amber: '#fff6db', mint: '#fff6db', iris: '#fff6db' },
  ffdc9b: { coral: '#ffdc9b', amber: '#ffdc9b', mint: '#ffdc9b', iris: '#ffdc9b' },
  fb8660: { coral: '#fb8660', amber: '#fbc460', mint: '#85d6cd', iris: '#6f6fec' },
  d42b22: { coral: '#d42b22', amber: '#d48322', mint: '#4da996', iris: '#3342c3' },
  ff8857: { coral: '#ff8857', amber: '#ffc857', mint: '#7fd7d0', iris: '#6a67ef' },
  fc3f25: { coral: '#fc3f25', amber: '#fca225', mint: '#59c8b5', iris: '#3945e8' },
  a10f26: { coral: '#a10f26', amber: '#a14e0f', mint: '#327e66', iris: '#1d3793' },
  ffbd78: { coral: '#ffbd78', amber: '#ffbd78', mint: '#ffbd78', iris: '#ffbd78' },
  ff6737: { coral: '#ff6737', amber: '#ffb837', mint: '#67cfc4', iris: '#4a4bec' },
  fa3b22: { coral: '#fa3b22', amber: '#fa9f22', mint: '#56c6b3', iris: '#3743e5' },
  b62025: { coral: '#b62025', amber: '#b66b20', mint: '#44927e', iris: '#2e41a8' },
  fff3cb: { coral: '#fff3cb', amber: '#fff3cb', mint: '#fff3cb', iris: '#fff3cb' },
  ffab67: { coral: '#ffab67', amber: '#ffda67', mint: '#8bdadb', iris: '#8275f1' },
  f25932: { coral: '#f25932', amber: '#f2aa32', mint: '#60c4b7', iris: '#4448e0' },
  f64625: { coral: '#f64625', amber: '#f6a225', mint: '#57c4b4', iris: '#3941e2' },
  b91d25: { coral: '#b91d25', amber: '#b9691d', mint: '#42947e', iris: '#2c40aa' },
  '5b122a': { coral: '#5b122a', amber: '#5b2b12', mint: '#24493a', iris: '#192b54' },
  ff9865: { coral: '#ff9865', amber: '#ffd065', mint: '#8adad5', iris: '#7974f0' },
  ff4f29: { coral: '#ff4f29', amber: '#ffac29', mint: '#5cccbc', iris: '#3d44eb' },
  e82524: { coral: '#e82524', amber: '#e88a24', mint: '#53b9a1', iris: '#374bd5' },
  ffefc4: { coral: '#ffefc4', amber: '#ffefc4', mint: '#ffefc4', iris: '#ffefc4' },
  fff3da: { coral: '#fff3da', amber: '#fff3da', mint: '#fff3da', iris: '#fff3da' },
  edb782: { coral: '#edb782', amber: '#edb782', mint: '#edb782', iris: '#edb782' },
  e78249: { coral: '#e78249', amber: '#e7b949', mint: '#6fc1be', iris: '#5f58d8' },
  ffce8d: { coral: '#ffce8d', amber: '#ffce8d', mint: '#ffce8d', iris: '#ffce8d' },
  fff1c5: { coral: '#fff1c5', amber: '#fff1c5', mint: '#fff1c5', iris: '#fff1c5' },
  eed2ac: { coral: '#eed2ac', amber: '#eed2ac', mint: '#eed2ac', iris: '#eed2ac' },
  c96c53: { coral: '#c96c53', amber: '#c99d53', mint: '#6fada5', iris: '#5e60be' },
  fee4a7: { coral: '#fee4a7', amber: '#fee4a7', mint: '#fee4a7', iris: '#fee4a7' },
  e54423: { coral: '#e54423', amber: '#e59923', mint: '#52b6a8', iris: '#353cd3' },
  '701426': { coral: '#701426', amber: '#703a14', mint: '#2a5a4a', iris: '#1d2e67' },
  ffb259: { coral: '#ffb259', amber: '#ffde59', mint: '#81d3d7', iris: '#7d69ef' },
  a52423: { coral: '#a52423', amber: '#a56723', mint: '#428676', iris: '#2f3d99' },
  '36101a': { coral: '#36101a', amber: '#361e10', mint: '#192d26', iris: '#141c32' },
  ee4a25: { coral: '#ee4a25', amber: '#eea025', mint: '#55beb0', iris: '#383edb' },
  ffab60: { coral: '#ffab60', amber: '#ffda60', mint: '#86d7d9', iris: '#7e6ff0' },
  fe5b34: { coral: '#fe5b34', amber: '#feb134', mint: '#64cec0', iris: '#474ceb' },
  ef3523: { coral: '#ef3523', amber: '#ef9623', mint: '#54beaa', iris: '#3645dc' },
  fff0c9: { coral: '#fff0c9', amber: '#fff0c9', mint: '#fff0c9', iris: '#fff0c9' },
  ffac5f: { coral: '#ffac5f', amber: '#ffda5f', mint: '#85d7d9', iris: '#7e6ef0' },
  f24625: { coral: '#f24625', amber: '#f2a025', mint: '#56c1b1', iris: '#3840df' },
};
