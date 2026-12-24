import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.SENTRY_ENVIRONMENT,
  normalizeDepth: 5,
  release: `coin.server@${process.env.npm_package_version}`,
  integrations: [
    Sentry.expressIntegration(),
    Sentry.extraErrorDataIntegration({
      captureErrorCause: true,
    }),
    Sentry.captureConsoleIntegration({
      levels: ['error'],
    }),
  ],
});

export default Sentry;
