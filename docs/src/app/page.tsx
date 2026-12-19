import { Garden } from '@/art/garden'
import { css, type TokenValue } from '@/css'
import { Butterfly } from '@/art/butterfly'
import { Framework, Frameworks } from '@/components/frameworks'
import * as Hero from '@/components/hero'
import * as Compare from '@/components/compare'
import { Compilation } from '@/components/compilation'
import * as Variants from '@/components/variants'
import { ButtonSource } from '@/components/button-source'
import * as Aliases from '@/components/aliases'
import * as Properties from '@/components/properties'
import * as Specificity from '@/components/specificity'
import * as Selectors from '@/components/selectors'

function Logo() {
  const [logoCn, logoSx] = logo()
  const [logoMarkCn, logoMarkSx] = logoMark()
  const [betaBadgeCn, betaBadgeSx] = betaBadge()

  return (
    <div className={logoCn} style={logoSx}>
      <svg
        className={logoMarkCn}
        style={logoMarkSx}
        role="img"
        aria-label="Tokenami"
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
      <span className={betaBadgeCn} style={betaBadgeSx}>
        beta
      </span>
    </div>
  )
}

const logo = css.compose({
  '--gap': 2,
  '--min-height': '2.75rem',
  '--letter-spacing': 'var(--tracking_compact)',
  '--line-height': 'var(--leading_tight)',
  '--font-weight': 'var(--weight_semibold)',
  '--display': 'flex',
  '--align-items': 'center',
  '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
  '--fluid-text-size-min': 'var(--fluid-text-size_lg)',
  '--fluid-text-size-max': 'var(--fluid-text-size_2xl)',
})

const logoMark = css.compose({ '--width': '.66em', '--height': 'auto' })

const betaBadge = css.compose({
  '--margin-inline-start': '0.25rem',
  '--padding-block': 0.75,
  '--padding-inline': 1.5,
  '--border-radius': 'var(--radius_2xs)',
  '--background-color': 'var(--mix-bg_shade)',
  '--mix-bg-color': 'var(--color_peach)',
  '--mix-bg-percent': 75,
  '--color': 'var(--color_peach)',
  '--font-size': 'var(--font-size_xs)',
  '--font-weight': 'var(--weight_medium)',
  '--letter-spacing': 'var(--tracking_normal)',
})

function ExternalArrow() {
  const [externalArrowCn, externalArrowSx] = externalArrow()

  return (
    <svg className={externalArrowCn} style={externalArrowSx} viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 12 12 2M3 2h9v9" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

const externalArrow = css.compose({ '--width': '0.8125rem', '--height': 'auto' })

function Navigation() {
  const [navigationCn, navigationSx] = navigation()
  const [navLinkCn, navLinkSx] = navLink()
  const [navDividerCn, navDividerSx] = navDivider()

  return (
    <nav className={navigationCn} style={navigationSx} aria-label="Main">
      <a className={navLinkCn} style={navLinkSx} href="#compilation">
        Examples
      </a>
      <span className={navDividerCn} style={navDividerSx} aria-hidden="true"></span>
      <a
        className={navLinkCn}
        style={navLinkSx}
        aria-label="GitHub"
        href="https://github.com/tokenami/tokenami"
        target="_blank"
        rel="noopener"
      >
        <GitHubMark />
      </a>
    </nav>
  )
}

const navigation = css.compose({
  '--gap': 'var(--fluid-gap-clamp_sm-xl)',
  '--fluid-gap-min': 3.5,
  '--fluid-gap-max': 9.5,
  '--display': 'flex',
  '--align-items': 'center',
  '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
  '--fluid-text-size-min': 'var(--fluid-text-size_sm)',
  '--fluid-text-size-max': 'var(--fluid-text-size_base)',
})

const navLink = css.compose({
  '--gap': 2.5,
  '--padding-inline': 2,
  '--margin-inline': '-0.5rem',
  '--min-height': '2.75rem',
  '--letter-spacing': 'var(--tracking_nav)',
  '--color': 'inherit',
  '--text-decoration': 'none',
  '--display': 'flex',
  '--align-items': 'center',
  '--hover_background': 'var(--gradient_none)',
  '--hover_color': 'var(--color_peach)',
})

const navDivider = css.compose({
  '--height': '1.4375rem',
  '--border-left': 'var(--border_divider)',
})

function GitHubMark() {
  const [githubMarkCn, githubMarkSx] = githubMark()
  return (
    <svg className={githubMarkCn} style={githubMarkSx} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 0A12 12 0 0 0 8.2 23.4Q9 23.6 9 22.8V20C5.6 20.7 5 18.4 5 18.4Q4.4 17 3.4 16.6Q3 16 4 16Q5.3 16 6.2 17.5Q7.2 19 9 18.2Q9 17.2 9.9 16.6C5.8 16 4 14.3 4 10.7Q4 8.6 5.6 7Q5 5.6 5.8 3.8Q7 3.5 9.3 5.1Q12 4.4 14.7 5.1Q17 3.5 18.2 3.8Q19 5.6 18.4 7Q20 8.6 20 10.7C20 14.3 18.2 16 14.1 16.6Q15 17.4 15 19V22.8Q15 23.6 15.8 23.4A12 12 0 0 0 12 0"
      />
    </svg>
  )
}

const githubMark = css.compose({ '--width': '1.5rem', '--height': 'auto' })

export default function Home() {
  const [mainCn, mainSx] = main()
  const [heroContentCn, heroContentSx] = heroContent()
  const [siteHeaderCn, siteHeaderSx] = siteHeader({
    className: heroContentCn,
    style: heroContentSx,
  })
  const [contentCn, contentSx] = content()
  const [footerCn, footerSx] = footer()
  const [footerLinkCn, footerLinkSx] = footerLink()
  const [endClass, endStyle] = footerLink({
    style: { '--color': 'var(--color_paper)', '--justify-self': 'end' },
  })

  return (
    <>
      <header className={siteHeaderCn} style={siteHeaderSx}>
        <Logo />
        <Navigation />
      </header>
      <main className={mainCn} style={mainSx}>
        <div
          {...css({
            '--background-image': 'var(--gradient_hero)',
            '--position': 'relative',
            '--before_content': "''",
            '--before_position': 'absolute',
            '--before_inset': '0',
            '--before_background-image': 'var(--gradient_garden)',
            '--before_background-position': 'center',
            '--before_mask-image':
              'linear-gradient(black 74%, rgb(0 0 0 / 14%) 91%, transparent 99%)',
            '--tablet_before_mask-image': 'linear-gradient(black 63%, transparent 85%)',
            '--phone_before_mask-image': 'linear-gradient(black 63%, transparent 79%)',
            '--before_background-size': '100% 100%',
            '--before_background-repeat': 'no-repeat',
            '--before_pointer-events': 'none',
            '--before_z-index': -1,
            '--tablet_before_background-size': '100% 82%',
            '--phone_before_background-size': 'var(--size_garden-phone)',
            '--phone_before_background-position': 'center 54%',
            '--padding-block-start': 'var(--space_header)',
            '--isolation': 'isolate',
          })}
        >
          <svg
            aria-hidden="true"
            {...css({
              '--position': 'absolute',
              '--bottom': 'var(--size_trail-offset)',
              '--width': '100%',
              '--height': 'var(--fluid-size_viewport)',
              '--fluid-size-min': 76,
              '--fluid-size-percent': 25,
              '--fluid-size-max': 100,
              '--z-index': -1,
              '--pointer-events': 'none',
              '--mask-image': 'linear-gradient(transparent 5%, black 42%, transparent 98%)',
              '--opacity': 0.42,
              '--tablet_opacity': 0.32,
              '--phone_opacity': 0.22,
            })}
            viewBox="0 0 1440 360"
            preserveAspectRatio="none"
          >
            <use href="/paper-garden.svg#trailing" />
          </svg>
          <div className={heroContentCn} style={heroContentSx}>
            <Hero.Root>
              <Hero.Intro />
              <Butterfly />
              <Hero.Palette />
              <Hero.Actions />
            </Hero.Root>
          </div>
        </div>
        <div className={contentCn} style={contentSx}>
          <Compilation />
          <Compare.Root>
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
            <Properties.Gradient />
          </Properties.Root>
          <Selectors.Root>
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
        </div>
      </main>
      <footer
        {...css({
          '--position': 'relative',
          '--isolation': 'isolate',
          '--overflow': 'clip',
          '--background-image': 'var(--gradient_footer-glow)',
        })}
      >
        <Garden variant="shore" />
        <Garden variant="bank" />
        <div className={contentCn} style={contentSx}>
          <div className={footerCn} style={footerSx}>
            <a className={footerLinkCn} style={footerLinkSx} href="#top">
              ↑ &nbsp; Back to top
            </a>
            <div
              {...css({
                '--display': 'flex',
                '--align-items': 'center',
                '--justify-content': 'center',
                '--color': 'var(--color_muted)',
                '--gap': 'var(--fluid-gap-clamp_sm-xl)',
                '--fluid-gap-min': 4,
                '--fluid-gap-max': 8,
                '--white-space': 'nowrap',
                '--tablet_width': '100%',
                '--tablet_order': -1,
                '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
                '--fluid-text-size-min': 'var(--fluid-text-size_sm)',
                '--fluid-text-size-max': 'var(--fluid-text-size_base)',
              })}
            >
              Works with
              <Frameworks>
                <Framework name="React" viewBox="195 780 39 39">
                  <g
                    transform="translate(214 799)"
                    fill="none"
                    stroke="var(--color_subtle)"
                    strokeWidth="1.55"
                  >
                    <ellipse rx="16.5" ry="6.25" transform="rotate(0)" />
                    <ellipse rx="16.5" ry="6.25" transform="rotate(60)" />
                    <ellipse rx="16.5" ry="6.25" transform="rotate(120)" />
                  </g>
                  <circle cx="214" cy="799" r="3" fill="var(--color_subtle)" />
                </Framework>
                <Framework name="Vue" viewBox="257 780 39 39">
                  <polygon
                    points="260,786 267,786 276,802 285,786 292,786 276,814"
                    fill="var(--color_subtle)"
                    opacity="1"
                  />
                  <polygon
                    points="267,786 272,786 276,793 280,786 285,786 276,802"
                    fill="var(--color_slate10)"
                    opacity="1"
                  />
                </Framework>
                <Framework name="Preact" viewBox="317 780 39 39">
                  <g transform="translate(336 799)">
                    <path d="M0 -17L15 -8.5V8.5L0 17 -15 8.5V-8.5Z" fill="var(--color_subtle)" />
                    <ellipse
                      rx="12"
                      ry="4.6"
                      fill="none"
                      stroke="var(--color_night)"
                      strokeWidth="1.35"
                      transform="rotate(40)"
                    />
                    <ellipse
                      rx="12"
                      ry="4.6"
                      fill="none"
                      stroke="var(--color_night)"
                      strokeWidth="1.35"
                      transform="rotate(-40)"
                    />
                    <circle cx="0" cy="0" r="2" fill="var(--color_night)" />
                  </g>
                </Framework>
                <Framework name="Solid" viewBox="377 780 39 39">
                  <g transform="translate(396 799)">
                    <path d="M-16 -3L-8 -14Q1 -18 16 -10L9 3Z" fill="var(--color_slate10)" />
                    <path d="M-16 -3Q-11 -14 11 -3L8 3Z" fill="var(--color_subtle)" />
                    <path d="M-16 9L-9 -2 16 4 8 15Q-2 18 -16 9Z" fill="var(--color_subtle)" />
                    <path d="M-9 -2Q1 -6 16 4Q10 14 -9 -2Z" fill="var(--color_slate10)" />
                  </g>
                </Framework>
                <Framework name="Qwik" viewBox="437 780 39 39">
                  <polygon
                    points="448,785 464,785 473,799 466,808 471,817 460,813 447,813 439,799"
                    fill="var(--color_subtle)"
                    opacity="1"
                  />
                  <polygon
                    points="448,785 463,800 458,800 470,816 451,798 456,798"
                    fill="var(--color_night)"
                    opacity="1"
                  />
                </Framework>
              </Frameworks>
            </div>
            <a
              className={endClass}
              href="https://github.com/tokenami/tokenami"
              target="_blank"
              rel="noopener"
              style={endStyle}
            >
              <GitHubMark />
              GitHub <ExternalArrow />
            </a>
          </div>
        </div>
        <img
          src="/butterfly-trail.svg"
          alt=""
          {...css({
            '--position': 'absolute',
            '--bottom': '0',
            '--inset-inline': '0',
            '--margin-inline': 'auto',
            '--height': 'var(--space_footer-garden)',
            '--width': '94%',
            '--max-width': '94rem',
            '--object-fit': 'contain',
            '--pointer-events': 'none',
            '--user-select': 'none',
          })}
        />
      </footer>
    </>
  )
}

const siteHeader = css.compose({
  '--position': 'absolute',
  '--inset-inline': '0',
  '--top': '0',
  '--z-index': 1,
  '--min-height': 'var(--space_header)',
  '--justify-content': 'space-between',
  '--display': 'flex',
  '--align-items': 'center',
})

const main = css.compose({ '--isolation': 'isolate', '--overflow-x': 'clip' })

const heroContent = css.compose({
  '--color': 'var(--color_paper)',
  '--width': '86.6667%',
  '--max-width': '78rem',
  '--margin-inline': 'auto',
  '--phone_width': '90%',
})

const content = css.compose({
  '--color': 'var(--color_paper)',
  '--max-width': '90rem',
  '--margin': 'auto',
  '--padding': 'var(--space_content)',
})

const footer = css.compose({
  '--display': 'grid',
  '--grid-template-columns': '1fr auto 1fr',
  '--tablet_display': 'flex',
  '--phone_justify-content': 'center',
  '--align-items': 'center',
  '--tablet_flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 3.0,
  '--border-top': 'var(--border_panel)',
  '--padding-top': 5,
  '--padding-bottom': 'var(--space_footer-garden)',
  '--color': 'var(--color_dim)',
})

const footerLink = css.compose({
  '--position': 'static',
  '--width': 'max-content',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--color': 'inherit',
  '--text-decoration': 'none',
  '--gap': 2.25,
  '--padding-block': 2.75,
  '--padding-inline': 4.0,
  '--border-radius': 'var(--radius_md)',
  '--hover_background': 'var(--color_hover)',
})
