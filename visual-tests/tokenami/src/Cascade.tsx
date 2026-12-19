import { css } from './css';

const parent = css.compose({ '--height': '10px', '--hover_height': '20px' } as {});
const child = css.compose({ '--height': 'inherit' });
const padded = css.compose({ '--padding': '20px' } as {});
const reset = css.compose({ '--padding': 'initial' });
const initialLeft = css.compose({ '--padding': '20px', '--padding-left': 'initial' } as {});
const inheritLeft = css.compose({ '--padding': '20px', '--padding-left': 'inherit' } as {});
const logical = css.compose({ '--padding-block': '3px', '--padding-block-start': '2px' } as {});

const responsive = css.compose({
  '--md_padding-inline': '3px',
  '--md_padding-inline-start': '2px',
} as {});

const gradient = css.compose({ '--gradient-from': 'red', '--child-p_gradient-to': 'blue' } as {});
const text = css.compose({ '--font-size': '15px' } as {});

export function Cascade() {
  const override = { '--padding': '20px' } as {};
  const [textClassName, textStyle] = text({ style: { '--display': 'block' } });
  const [gradientClassName] = gradient();
  const [parentClassName] = parent();
  const [childClassName] = child();
  const [initialLeftClassName] = initialLeft();
  const [inheritLeftClassName] = inheritLeft();
  const [overrideLeftClassName, overrideLeftStyle] = inheritLeft({
    style: { '--padding-left': '5px' } as {},
  });
  const [overrideAllClassName, overrideAllStyle] = inheritLeft({
    style: { '--padding': '8px' } as {},
  });
  const [paddedClassName] = padded();
  const [resetClassName] = reset();
  const [responsiveClassName, responsiveStyle] = responsive({
    style: { '--md_padding': '10px 15px 20px 25px' } as {},
  });
  const [logicalClassName, logicalStyle] = logical({ style: override });
  return (
    <>
      <div className={gradientClassName} data-testid="gradient-source">
        <p>
          <span
            data-testid="nested-gradient"
            {...css({ '--background-image': 'var(--gradient_to-b)' })}
          />
        </p>
      </div>
      <div {...css({ '--font-size': '20px', '--md_font-size': '30px' } as {})}>
        <span data-testid="own-size" {...css({ '--font-size': '14px' } as {})}>
          Own
        </span>
        <span data-testid="relative-size" {...css({ '--font-size': '0.5em' } as {})}>
          <span data-testid="inherited-size" {...css({ '--display': 'block' })}>
            Inherited
          </span>
        </span>
        <span data-testid="component-size" className={textClassName} style={textStyle}>
          Component
        </span>
      </div>
      <div className={parentClassName} data-testid="parent">
        <div data-testid="inherit" className={childClassName} />
        <div data-testid="utility-inherit" {...css({ '--height': 'inherit' })} />
        <div data-testid="native-inherit" style={{ height: 'inherit' }} />
      </div>
      <div style={{ padding: 40 }}>
        <div data-testid="initial-left" className={initialLeftClassName} />
        <div
          data-testid="utility-initial"
          {...css({ '--padding': '20px', '--padding-left': 'initial' } as {})}
        />
        <div data-testid="inherit-left" className={inheritLeftClassName} />
        <div
          data-testid="override-left"
          className={overrideLeftClassName}
          style={overrideLeftStyle}
        />
        <div data-testid="override-all" className={overrideAllClassName} style={overrideAllStyle} />
      </div>
      <div className={paddedClassName}>
        <div data-testid="reset" className={resetClassName} />
      </div>
      <div
        data-testid="responsive-logical"
        className={responsiveClassName}
        style={responsiveStyle}
      />
      <div data-testid="logical" className={logicalClassName} style={logicalStyle} />
      <div
        data-testid="partial"
        {...css(
          {
            '--padding-block': '3px',
            '--padding-block-start': '2px',
            '--display': 'flex',
          } as {},
          override
        )}
      />
    </>
  );
}
