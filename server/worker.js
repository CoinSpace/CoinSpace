import './Sentry.js';

import tasks from './lib/tasks.js';

await Promise.all([
  tasks.cacheFees(5 * 60 * 1000), // 5 minutes
  tasks.cacheGithubReleases(10 * 60 * 1000), // 10 minutes
]).catch((error) => {
  console.error('error', error);
});
