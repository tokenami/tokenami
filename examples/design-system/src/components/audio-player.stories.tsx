import { css } from '../css';
import { withDefaultConfig } from '../../.storylite/with-default-config';
import * as AudioPlayer from './audio-player';

const story = withDefaultConfig<typeof PlayerExample>({
  title: 'AudioPlayer',
  component: PlayerExample,
});

export const DefaultStory: typeof story = {
  name: 'AudioPlayer',
};

function PlayerExample() {
  return (
    <AudioPlayer.Root {...css({ '--max-width': 180 })}>
      <AudioPlayer.Player>
        <AudioPlayer.Controls />
        <AudioPlayer.Scrubber />
      </AudioPlayer.Player>
      <AudioPlayer.Volume />
    </AudioPlayer.Root>
  );
}

/* ---------------------------------------------------------------------------------------------- */

export default story;
