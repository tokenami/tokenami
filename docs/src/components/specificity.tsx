'use client';
import * as Code from './code';
import * as Demo from './demo';
import * as Switch from './switch';
import { ConfigCode } from './config-code';
import { createContext } from 'react';
import { useRequiredContext } from './use-required-context';
import { useState } from 'react';
import { color, css, type TokenamiStyle } from '@/css';
import { Panel } from './panel';

function Menu({
  hovered,
  focused,
  tokenami,
  ...props
}: TokenamiStyle<{ className?: string; hovered: boolean; focused: boolean; tokenami: boolean }>) {
  const state = tokenami ? 'tokenami' : hovered ? 'hover' : focused ? 'focus' : undefined;
  const [className, style] = menu({ state }, props);
  const [chevronCn, chevronSx] = chevron();

  return (
    <button
      inert
      className={className}
      data-hover={hovered ? '' : undefined}
      data-focus={focused ? '' : undefined}
      style={style}
    >
      Menu
      <svg
        aria-hidden="true"
        viewBox="0 0 10 10"
        fill="none"
        className={chevronCn}
        style={chevronSx}
      >
        <path
          d="M1.5 3.25 5 6.75 8.5 3.25"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

const chevron = css.compose({
  '--width': '0.625rem',
  '--height': '0.625rem',
  '--color': 'var(--color_current)',
});

const menu = css.compose({
  '--font-size': 'var(--font-size_lg)',
  '--font-weight': 'var(--weight_semibold)',
  '--line-height': 'var(--leading_tight)',
  '--color': 'var(--color_ink)',
  '--background-color': 'var(--color_paper)',
  '--background-image': 'var(--gradient_sheen)',
  '--border': 'var(--border_none)',
  '--position': 'relative',
  '--keyboard-ring_content': "''",
  '--keyboard-ring_position': 'absolute',
  '--keyboard-ring_inset': '-0.4375rem',
  '--keyboard-ring_border': 'var(--border_focus)',
  '--keyboard-ring_border-radius': 'var(--radius_panel)',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--gap': 1.5,
  '--padding-block': 3.75,
  '--padding-inline': 6.75,
  '--border-radius': 'var(--radius_lg)',
  variants: {
    state: {
      hover: { '--background-color': 'var(--color_coral)' },
      focus: { '--background-color': 'var(--color_mint)' },
      tokenami: {
        '--pointer_background-color': 'var(--color_coral)',
        '--keyboard_background-color': 'var(--color_mint)',
      },
    },
  },
});

const Context = createContext<{
  hovered: boolean;
  setHovered: (hovered: boolean) => void;
  focused: boolean;
  setFocused: (focused: boolean) => void;
} | null>(null);

export function Root({ children }: React.PropsWithChildren) {
  const [hovered, setHovered] = useState(true);
  const [focused, setFocused] = useState(true);
  return (
    <Demo.Root
      id="specificity"
      aria-labelledby="selector-specificity"
      style={{
        '--display': 'grid',
        '--grid-template-columns': 'minmax(0,1fr) auto',
        '--column-gap': 10,
        '--row-gap': 'var(--fluid-row-gap-clamp_sm-xl)',
        '--fluid-row-gap-min': 5,
        '--fluid-row-gap-max': 9,
        '--tablet_grid-template-columns': '100%',
      }}
    >
      <header>
        <Demo.Title id="selector-specificity">Scale without specificity creep</Demo.Title>
        <Demo.Description>
          Define selectors in your Tokenami config to flatten their specificity. When multiple
          selectors set the same property, specificity follows config order regardless of any new
          conditions you add in the future.
        </Demo.Description>
      </header>
      <Context.Provider value={{ hovered, focused, setHovered, setFocused }}>
        {children}
      </Context.Provider>
    </Demo.Root>
  );
}

export function Controls() {
  const { hovered, focused, setHovered, setFocused } = useRequiredContext(Context);

  return (
    <div
      {...css({
        '--display': 'flex',
        '--align-self': 'center',
        '--justify-self': 'end',
        '--font-size': 'var(--font-size_description)',
        '--gap': 5,
      })}
      role="group"
      aria-label="Preview button states"
    >
      <Switch.Root style={{ '--min-height': '2rem' }}>
        <Switch.Input checked={hovered} onChange={(e) => setHovered(e.target.checked)} />
        Hover
      </Switch.Root>
      <Switch.Root style={{ '--min-height': '2rem' }}>
        <Switch.Input checked={focused} onChange={(e) => setFocused(e.target.checked)} />
        Focus
      </Switch.Root>
    </div>
  );
}

export function Panels({ children }: React.PropsWithChildren) {
  return (
    <div
      {...css({
        '--display': 'grid',
        '--grid-column': '1 / -1',
        '--grid-template-columns': 'var(--layout_comparison-columns)',
        '--gap': 5.5,
      })}
    >
      {children}
    </div>
  );
}

export function Plain() {
  return (
    <Preview>
      <Code.Highlight>:not(:disabled)</Code.Highlight>
      {':hover {\n  background-color: '}
      <Code.Token kind="string">{color.coral}</Code.Token>
      {';\n}\n\n:focus {\n  background-color: '}
      <Code.Token kind="string">{color.mint}</Code.Token>
      {';\n}'}
    </Preview>
  );
}

function Preview({ tokenami = false, children }: React.PropsWithChildren<{ tokenami?: boolean }>) {
  const { hovered, focused } = useRequiredContext(Context);
  const winner = focused && (tokenami || !hovered) ? 'Focus' : hovered ? 'Hover' : 'Base';
  const [panelCn, panelSx] = panel();
  const [demoTitleCn, demoTitleSx] = demoTitle();
  const [stageCn, stageSx] = stage();
  const [captionCn, captionSx] = caption();
  const [sourceBlockCn, sourceBlockSx] = sourceBlock();

  return (
    <Panel className={panelCn} style={panelSx}>
      <h3 className={demoTitleCn} style={demoTitleSx}>
        {tokenami ? 'Tokenami' : 'Plain CSS'}{' '}
        <span
          className={captionCn}
          style={captionSx}
          role="status"
          aria-label={`Selector specificity. ${winner} colour`}
        >
          <span {...css(winner === 'Hover' && { '--color': 'var(--color_coral)' })}>
            Hover {tokenami ? '0,1,0' : '0,2,0'}
          </span>
          <span aria-hidden="true">·</span>
          <span {...css(winner === 'Focus' && { '--color': 'var(--color_mint)' })}>
            Focus 0,1,0
          </span>
        </span>
      </h3>
      <div className={stageCn} style={stageSx}>
        <Menu hovered={hovered} focused={focused} tokenami={tokenami} />
      </div>
      <Code.Root className={sourceBlockCn} style={sourceBlockSx}>
        {children}
      </Code.Root>
    </Panel>
  );
}

const demoTitle = css.compose({
  '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
  '--fluid-text-size-min': 'var(--fluid-text-size_lg)',
  '--fluid-text-size-max': 'var(--fluid-text-size_2xl)',
  '--margin': '0',
  '--padding-block': 4.5,
  '--padding-inline': 'var(--fluid-px-clamp_sm-xl)',
  '--fluid-px-min': 4,
  '--fluid-px-max': 6.5,
  '--letter-spacing': 'var(--tracking_snug)',
  '--font-weight': 'var(--weight_medium)',
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 'var(--fluid-gap-clamp_sm-xl)',
  '--fluid-gap-min': 2,
  '--fluid-gap-max': 3,
});

const stage = css.compose({
  '--display': 'grid',
  '--place-items': 'center',
  '--height': 'var(--fluid-height-clamp_sm-lg)',
  '--fluid-height-min': 42,
  '--fluid-height-max': 52,
  '--border-top': 'var(--border_panel)',
  '--background': 'var(--gradient_demo-menu-sky)',
});

const panel = css.compose({
  '--display': 'grid',
  '--grid-template-columns': 'minmax(0,1fr)',
  '--grid-template-rows': 'auto auto 1fr',
});

const caption = css.compose({
  '--letter-spacing': 'var(--tracking_normal)',
  '--font-weight': 'var(--weight_normal)',
  '--display': 'flex',
  '--gap': 'var(--fluid-gap-clamp_sm-xl)',
  '--fluid-gap-min': 1.5,
  '--fluid-gap-max': 3,
  '--color': 'var(--color_muted)',
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
  '--fluid-text-size-min': 'var(--fluid-text-size_xs)',
  '--fluid-text-size-max': 'var(--fluid-text-size_sm)',
});

const sourceBlock = css.compose({
  '--padding-block': 'var(--fluid-py-clamp_md-2xl)',
  '--fluid-py-min': 4.5,
  '--fluid-py-max': 6,
  '--padding-inline': 'var(--fluid-px-clamp_sm-xl)',
  '--fluid-px-min': 4,
  '--fluid-px-max': 6.5,
  '--background': 'var(--color_code)',
  '--border-top': 'var(--border_panel)',
  '--overflow-x': 'auto',
});

export function Tokenami() {
  return (
    <Preview tokenami>
      <ConfigCode>
        <Code.Token kind="property">selectors</Code.Token>
        {': {\n      '}
        <Code.Token kind="property">hover</Code.Token>
        {': '}
        <Code.Token kind="string">
          {"'&"}
          <Code.Highlight>:not(:disabled)</Code.Highlight>
          {":hover'"}
        </Code.Token>
        {',\n      '}
        <Code.Token kind="property">focus</Code.Token>
        {': '}
        <Code.Token kind="string">{"'&:focus'"}</Code.Token>
        {',\n    },'}
      </ConfigCode>
      {'\n\n'}
      <Code.Inline>
        <Code.Token kind="keyword">const</Code.Token> <Code.Token kind="property">menu</Code.Token>
        {' = '}
        <Code.Token kind="call">css</Code.Token>
        {'({\n  '}
        <Code.Token kind="key">{"'--hover_bg'"}</Code.Token>
        {': '}
        <Code.Token kind="string">{`'${color.coral}'`}</Code.Token>
        {',\n  '}
        <Code.Token kind="key">{"'--focus_bg'"}</Code.Token>
        {': '}
        <Code.Token kind="string">{`'${color.mint}'`}</Code.Token>
        {',\n});'}
      </Code.Inline>
    </Preview>
  );
}
