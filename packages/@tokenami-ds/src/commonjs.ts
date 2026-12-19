import dsConfig from './config';
import { aliases } from './aliases';

// Keep require('@tokenami/ds') callable and expose aliases without calling it.
export default Object.assign(dsConfig, { aliases });
