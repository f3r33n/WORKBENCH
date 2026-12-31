import packageMeta from '../../../package.json';

// Application Metadata Derived From Project Configuration

export const WORKBENCH_APP_INFO = {
  name: 'WORKBENCH',
  version: packageMeta.version,
  description: packageMeta.description,
} as const;
