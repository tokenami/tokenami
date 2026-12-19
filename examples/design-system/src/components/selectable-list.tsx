import * as React from 'react';
import { css, type TokenamiStyle } from '../css';
import { Slot } from '@radix-ui/react-slot';

/* -------------------------------------------------------------------------------------------------
 * SelectableList
 * -----------------------------------------------------------------------------------------------*/

interface SelectableListProps extends TokenamiStyle<React.ComponentProps<'ol'>> {}

const SelectableList = (props: SelectableListProps) => {
  const [className, style] = selectableList(props);
  return <ol {...props} className={className} style={style} />;
};

SelectableList.displayName = 'SelectableList';

/* -------------------------------------------------------------------------------------------------
 * SelectableListItem
 * -----------------------------------------------------------------------------------------------*/

interface SelectableListItemProps extends TokenamiStyle<React.ComponentProps<'li'>> {
  isSelected?: boolean;
}

const SelectableListItem = ({ isSelected, ...props }: SelectableListItemProps) => {
  const [className, style] = selectableListItem(props);
  return (
    <li
      {...props}
      className={`group ${className}`}
      style={style}
      data-selected={isSelected ? '' : undefined}
    />
  );
};

SelectableListItem.displayName = 'SelectableListItem';

/* -------------------------------------------------------------------------------------------------
 * SelectableListTrigger
 * -----------------------------------------------------------------------------------------------*/

interface SelectableListTriggerProps extends TokenamiStyle<React.ComponentProps<'button'>> {
  asChild?: boolean;
}

const SelectableListTrigger = ({ asChild = false, ...props }: SelectableListTriggerProps) => {
  const Comp = asChild ? Slot : 'button';

  const [className, style] = selectableListTrigger(props);
  return <Comp {...props} className={className} style={style} />;
};

SelectableListTrigger.displayName = 'SelectableListTrigger';

/* ---------------------------------------------------------------------------------------------- */

const selectableList = css.compose({
  '--display': 'grid',
  '--gap': 1,
});

const selectableListItem = css.compose({
  '--position': 'relative',
  '--isolation': 'isolate',
  '--overflow': 'hidden',
  '--border-radius': 'var(--radii_md)',
  '--hover-within_background-color': 'var(--color_gray3)',
  '--{&[data-selected]}_background-color': 'var(--color_gray4)',
  '--p': 2,
});

const selectableListTrigger = css.compose({
  '--transition': 'var(--morph_colors)',
  '--position': 'absolute',
  '--inset': 0,
  '--z-index': 1,
});

export {
  SelectableList,
  SelectableListItem,
  SelectableListTrigger,
  //
  SelectableList as Root,
  SelectableListItem as Item,
  SelectableListTrigger as Trigger,
};
