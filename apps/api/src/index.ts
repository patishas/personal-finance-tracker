import 'dotenv/config';
import { validateEnv } from './utils/env';
import { env } from './utils/env';
import { createApp } from './app';

validateEnv();

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`API server running on port ${env.PORT}`);
});
