import * as Sentry from '@sentry/node';
import path from 'node:path';

const { name } = path.parse(process.argv[1]); // server or worker

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.SENTRY_ENVIRONMENT,
  normalizeDepth: 5,
  release: `coin.${name}@${process.env.npm_package_version}`,
  integrations: [
    ...(name === 'server' ? [Sentry.expressIntegration()] : []),
    Sentry.extraErrorDataIntegration({
      captureErrorCause: true,
    }),
    Sentry.captureConsoleIntegration({
      levels: ['error'],
    }),
  ],
});

export default Sentry;
