import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { validateEnv } from '../src/config/env.js';

let cachedApp = null;
let envValidated = false;

const getApp = () => {
  if (!cachedApp) {
    cachedApp = createApp();
  }
  return cachedApp;
};

const dispatchToApp = (app, req, res) =>
  new Promise((resolve, reject) => {
    const cleanup = () => {
      res.off('finish', onDone);
      res.off('close', onDone);
    };
    const onDone = () => {
      cleanup();
      resolve();
    };

    res.on('finish', onDone);
    res.on('close', onDone);

    try {
      app(req, res);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });

export default async function handler(req, res) {
  try {
    if (!envValidated) {
      validateEnv();
      envValidated = true;
    }

    await connectDB();

    const app = getApp();
    await dispatchToApp(app, req, res);
  } catch (error) {
    console.error(
      '[Vercel API] Request failed during initialization:',
      error?.message || 'Unknown error'
    );
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Internal server error.',
      });
    }
  }
}
