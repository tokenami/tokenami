import * as React from 'react';
import { css, type TokenamiStyle } from '../css';

/* -------------------------------------------------------------------------------------------------
 * ButtonGroup
 * -----------------------------------------------------------------------------------------------*/

const ButtonGroup = (props: TokenamiStyle<React.ComponentProps<'div'>>) => {
  const [className, style] = buttonGroup(props);
  return <div {...props} className={className} style={style} />;
};

const buttonGroup = css.compose({
  '--display': 'flex',
  '--gap': 1.5,
  '--overflow-x': 'auto',
  '--scrollbar-width': 'none',
  '--webkit-scrollbar_display': 'none',
  '--min-width': 0,
});

/* ---------------------------------------------------------------------------------------------- */

export { Button, Icon } from './button';
export { ButtonGroup as Root };
