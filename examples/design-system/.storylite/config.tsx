import type { SLAppComponentProps } from '@storylite/storylite';
import { createCss } from '@tokenami/css';
import { aliases } from '../src/aliases';

createCss({ aliases }, { escapeSpecialChars: false });

const config: Partial<SLAppComponentProps> = {
  title: ' ⚡️ StoryLite React',
  defaultStory: 'index-default',
  useIframeStyles: false,
};

export default config;
