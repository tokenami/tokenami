import * as React from 'react';
import * as Button from '@/components/button';
import { css, type TokenamiStyle } from '@/css';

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

const ButtonGroupButton = Button.Root;
const ButtonGroupIcon = Button.Icon;

export { ButtonGroup as Root, ButtonGroupButton as Button, ButtonGroupIcon as Icon };
