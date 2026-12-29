import type ts from 'typescript/lib/tsserverlibrary.js';

interface Logger {
  log(message: string): void;
  error(message: string): void;
}

class LanguageServiceLogger implements Logger {
  constructor(private info: ts.server.PluginCreateInfo) {}

  log(message: string) {
    this.info.project.projectService.logger.info(`Tokenami:: ${message}`);
  }

  error(message: string) {
    this.log(message);
  }
}

/* ---------------------------------------------------------------------------------------------- */

export { LanguageServiceLogger };
export type { Logger };
