import type { TokenValue } from '@tokenami/css'
import { Guide } from '@/art/Guide'
import { css } from '@/css'
import { Butterfly } from '@/art/Butterfly'
import * as Hero from '@/components/hero'
import * as Compare from '@/components/compare'
import { Compilation } from '@/components/compilation'
import * as Variants from '@/components/variants'
import { ButtonSource } from '@/components/button-source'
import * as Aliases from '@/components/aliases'
import * as Properties from '@/components/properties'
import * as Specificity from '@/components/specificity'
import * as Selectors from '@/components/selectors'

export default function Home() {
  return (
    <>
      <header
        id="Hero"
        style={css({
          '--font-family': 'var(--font_sans)',
          '--line-height': 1.5,
          '--color': 'var(--color_paper)',
          '--background-image': 'var(--gradient_hero)',
          '--isolation': 'isolate',
          '--overflow': 'clip',
        })}
      >
        <div
          className="heroInner"
          style={css({
            '--width': 'min(86.6667%,78rem)',
            '--margin-inline': 'auto',
            '--phone_width': '90%',
          })}
        >
          <div
            style={css({
              '--min-height': 'clamp(5.125rem,6.94vw,6.25rem)',
              '--justify-content': 'space-between',
              '--border-bottom': '0.0625rem solid #f3dcd126',
              '--display': 'flex',
              '--align-items': 'center',
              '--phone_min-height': '4.375rem',
            })}
            className="heroNav"
          >
            <a
              className="brand"
              style={css({
                '--gap': 2,
                '--min-height': '2.75rem',
                '--letter-spacing': 'var(--tracking_compact)',
                '--line-height': '1.2',
                '--font-weight': 'var(--weight_bold)',
                '--color': 'inherit',
                '--text-decoration': 'none',
                '--display': 'flex',
                '--align-items': 'center',
                '--hover_background': 'var(--gradient_none)',
                '--hover_color': 'var(--color_peach)',
                '--phone_gap': 1.75,
                '--font-size': 'var(--font-size_3xl)',
                '--tablet_font-size': 'var(--font-size_2xl)',
                '--phone_font-size': 'var(--font-size_xl)',
              })}
              href="#Hero"
            >
              <svg
                style={css({ '--width': '.66em', '--height': 'auto' })}
                aria-hidden="true"
                viewBox="69 36 68 135"
              >
                <rect
                  x="102.75"
                  y="70"
                  width="33.4"
                  height="33.4"
                  rx="0"
                  fill={'var(--color_peach)' satisfies TokenValue<'color'>}
                  stroke="none"
                />
                <path
                  d="M69.35 36.6h33.4v66.8L69.35 70ZM69.35 103.4h33.4a33.4 33.4 0 0 0 33.4 33.4v33.4a66.8 66.8 0 0 1-66.8-66.8Z"
                  fill={'var(--color_coral)' satisfies TokenValue<'color'>}
                />
              </svg>
              Tokenami
              <span
                style={css({
                  '--margin-inline-start': '0.25rem',
                  '--padding-block': 0.75,
                  '--padding-inline': 1.5,
                  '--border-radius': 'var(--radius_2xs)',
                  '--background-color': 'var(--color_soft)',
                  '--color': 'var(--color_peach)',
                  '--font-size': 'var(--font-size_xs)',
                  '--phone_font-size': 'var(--font-size_2xs)',
                  '--font-weight': 'var(--weight_medium)',
                  '--letter-spacing': 'var(--tracking_normal)',
                })}
              >
                beta
              </span>
            </a>
            <nav
              style={css({
                '--gap': 'var(--space_navigation)',
                '--display': 'flex',
                '--align-items': 'center',
                '--phone_font-size': 'var(--font-size_sm)',
                '--phone_gap': 3.5,
              })}
              aria-label="Main"
            >
              <a style={navLinkStyle} href="#compilation">
                Examples
              </a>
              <span
                style={css({
                  '--height': '1.4375rem',
                  '--border-left': '0.0625rem solid #fff5e836',
                })}
                className="navDivider"
                aria-hidden="true"
              ></span>
              <a
                style={navLinkStyle}
                className="github"
                aria-label="GitHub"
                href="https://github.com/tokenami/tokenami"
                target="_blank"
                rel="noopener"
              >
                <svg
                  style={css({ '--width': '1.5rem', '--height': 'auto' })}
                  className="githubIcon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#fff5e8"
                    d="M12 0A12 12 0 0 0 8.2 23.4Q9 23.6 9 22.8V20C5.6 20.7 5 18.4 5 18.4Q4.4 17 3.4 16.6Q3 16 4 16Q5.3 16 6.2 17.5Q7.2 19 9 18.2Q9 17.2 9.9 16.6C5.8 16 4 14.3 4 10.7Q4 8.6 5.6 7Q5 5.6 5.8 3.8Q7 3.5 9.3 5.1Q12 4.4 14.7 5.1Q17 3.5 18.2 3.8Q19 5.6 18.4 7Q20 8.6 20 10.7C20 14.3 18.2 16 14.1 16.6Q15 17.4 15 19V22.8Q15 23.6 15.8 23.4A12 12 0 0 0 12 0"
                  />
                </svg>
                <span style={css({ '--phone_display': 'none' })}>GitHub</span>
                <svg
                  style={css({
                    '--width': '0.8125rem',
                    '--height': 'auto',
                    '--phone_display': 'none',
                  })}
                  className="external"
                  viewBox="0 0 14 14"
                  aria-hidden="true"
                >
                  <path
                    d="M2 12 12 2M3 2h9v9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
              </a>
            </nav>
          </div>
          <Hero.Root>
            <Hero.Intro />
            <Butterfly />
            <div
              className="frameworks"
              style={css({
                '--display': 'flex',
                '--align-items': 'center',
                '--grid-area': 'frameworks',
                '--color': 'var(--color_muted)',
                '--gap': 'var(--space_logos)',
                '--white-space': 'nowrap',
                '--tablet_justify-content': 'center',
                '--tablet_width': '100%',
                '--tablet_margin-top': 9,
                '--phone_font-size': 'var(--font-size_sm)',
                '--phone_gap': 4,
                '--phone_margin-top': 6.5,
              })}
            >
              Works with
              <Hero.Frameworks>
                <Hero.Framework name="React" viewBox="195 780 39 39">
                  <g transform="translate(214 799)" fill="none" stroke="#c2c3cb" strokeWidth="1.55">
                    <ellipse rx="16.5" ry="6.25" transform="rotate(0)" />
                    <ellipse rx="16.5" ry="6.25" transform="rotate(60)" />
                    <ellipse rx="16.5" ry="6.25" transform="rotate(120)" />
                  </g>
                  <circle cx="214" cy="799" r="3" fill="#c2c3cb" />
                </Hero.Framework>
                <Hero.Framework name="Vue" viewBox="257 780 39 39">
                  <polygon
                    points="260,786 267,786 276,802 285,786 292,786 276,814"
                    fill="#c2c3cb"
                    opacity="1"
                  />
                  <polygon
                    points="267,786 272,786 276,793 280,786 285,786 276,802"
                    fill="#888a99"
                    opacity="1"
                  />
                </Hero.Framework>
                <Hero.Framework name="React Native" viewBox="317 780 39 39">
                  <g transform="translate(336 799)">
                    <path d="M0 -17L15 -8.5V8.5L0 17 -15 8.5V-8.5Z" fill="#c2c3cb" />
                    <ellipse
                      rx="12"
                      ry="4.6"
                      fill="none"
                      stroke="#101522"
                      strokeWidth="1.35"
                      transform="rotate(40)"
                    />
                    <ellipse
                      rx="12"
                      ry="4.6"
                      fill="none"
                      stroke="#101522"
                      strokeWidth="1.35"
                      transform="rotate(-40)"
                    />
                    <circle cx="0" cy="0" r="2" fill="#101522" />
                  </g>
                </Hero.Framework>
                <Hero.Framework name="Solid" viewBox="377 780 39 39">
                  <g transform="translate(396 799)">
                    <path d="M-16 -3L-8 -14Q1 -18 16 -10L9 3Z" fill="#868696" />
                    <path d="M-16 -3Q-11 -14 11 -3L8 3Z" fill="#c2c3cb" />
                    <path d="M-16 9L-9 -2 16 4 8 15Q-2 18 -16 9Z" fill="#c2c3cb" />
                    <path d="M-9 -2Q1 -6 16 4Q10 14 -9 -2Z" fill="#868696" />
                  </g>
                </Hero.Framework>
                <Hero.Framework name="Qwik" viewBox="437 780 39 39">
                  <polygon
                    points="448,785 464,785 473,799 466,808 471,817 460,813 447,813 439,799"
                    fill="#c2c3cb"
                    opacity="1"
                  />
                  <polygon
                    points="448,785 463,800 458,800 470,816 451,798 456,798"
                    fill="#101522"
                    opacity="1"
                  />
                </Hero.Framework>
              </Hero.Frameworks>
            </div>
            <Hero.Palette />
          </Hero.Root>
        </div>
      </header>
      <main style={css({ '--isolation': 'isolate', '--overflow-x': 'clip' })}>
        <div
          id="labs"
          style={css({
            '--font': '1rem/1.5 var(--font_sans)',
            '--color': 'var(--color_paper)',
            '--max-width': '90rem',
            '--margin': 'auto',
            '--padding': 'var(--space_content)',
            '--box-sizing': 'border-box',
          })}
        >
          <Compilation />
          <Compare.Root
            guide={<Guide style={{ '--left': '-1rem', '--width': 'max(26rem,62cqi)' }} />}
          >
            <Compare.Intro />
            <Compare.DocsLink />
          </Compare.Root>
          <Variants.Root>
            <Variants.Preview />
            <ButtonSource />
          </Variants.Root>
          <Aliases.Root>
            <Aliases.Editor />
            <Aliases.Preview />
          </Aliases.Root>
          <Properties.Root>
            <Properties.Fluid />
            <Properties.Divider />
            <Properties.Sky />
          </Properties.Root>
          <Selectors.Root guide={<Guide style={{ '--left': 'calc(100% + 1rem)' }} />}>
            <Selectors.Editor />
            <Selectors.Preview />
          </Selectors.Root>
          <Specificity.Root>
            <Specificity.Controls />
            <Specificity.Panels>
              <Specificity.Plain />
              <Specificity.Tokenami />
            </Specificity.Panels>
          </Specificity.Root>
          <footer
            style={css({
              '--display': 'flex',
              '--align-items': 'center',
              '--flex-wrap': 'wrap',
              '--justify-content': 'space-between',
              '--gap': 3.0,
              '--border-top': 'var(--border_panel)',
              '--padding-top': 5,
              '--padding-bottom': 10,
              '--color': 'var(--color_dim)',
            })}
          >
            <a style={footerLinkStyle} href="#Hero">
              ↑ &nbsp; Back to top
            </a>
            <a style={footerLinkStyle} href="https://github.com/tokenami/tokenami#installation">
              Get started with Tokenami &nbsp; ↗
            </a>
          </footer>
        </div>
      </main>
    </>
  )
}

const navLinkStyle = css({
  '--gap': 2.5,
  '--min-height': '2.75rem',
  '--letter-spacing': 'var(--tracking_nav)',
  '--color': 'inherit',
  '--text-decoration': 'none',
  '--display': 'flex',
  '--align-items': 'center',
  '--hover_background': 'var(--gradient_none)',
  '--hover_color': 'var(--color_peach)',
})

const footerLinkStyle = css({
  '--position': 'static',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--color': 'inherit',
  '--text-decoration': 'none',
  '--gap': 2.25,
  '--font': 'inherit',
  '--padding-block': 2.75,
  '--padding-inline': 4.0,
  '--border-radius': 'var(--radius_md)',
  '--hover_background': 'var(--color_hover)',
})
