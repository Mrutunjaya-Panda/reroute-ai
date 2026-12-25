import { z } from 'zod';
import { loadTmsConfig } from './tms.js';
import { loadGeminiConfig } from './gemini.js';
import { loadConversationConfig } from './conversation.js';
import { loadBrowserConfig } from './browser.js';

const CONFIG_KEYS = Object.freeze([
  'NODE_ENV',
  'PORT',
  'HOST',
  'MONGODB_URI',
  'MONGODB_MAX_POOL_SIZE',
  'MONGODB_MIN_POOL_SIZE',
  'MONGODB_SERVER_SELECTION_TIMEOUT_MS',
  'MONGODB_CONNECT_TIMEOUT_MS',
  'LOG_LEVEL',
  'TRUST_PROXY_HOPS',
  'EVAL_ROUTES_ENABLED',
  'EVAL_TURN_BUDGET_MS',
]);

const BASE10_INTEGER_PATTERN = /^\d+$/;
const MONGODB_URI_PATTERN = /^mongodb(\+srv)?:\/\/\S+$/;

/**
 * Build a schema for an environment variable holding a base-10 non-negative
 * integer string. Strings are validated before numeric coercion so malformed
 * input such as "", "   ", "1.5" or "1e3" is rejected instead of becoming 0.
 */
function integerEnvVar({ defaultValue, min, max = Number.MAX_SAFE_INTEGER }) {
  return z
    .string({ error: 'must be a base-10 non-negative integer' })
    .trim()
    .regex(BASE10_INTEGER_PATTERN, { error: 'must be a base-10 non-negative integer' })
    .transform((value) => Number(value))
    .pipe(
      z
        .number({ error: 'must be an integer' })
        .int({ error: 'must be an integer' })
        .min(min, { error: `must be >= ${min}` })
        .max(max, { error: `must be <= ${max}` })
    )
    .default(defaultValue);
}

const configSchema = z
  .strictObject({
    NODE_ENV: z
      .enum(['development', 'test', 'production'], {
        error: 'must be one of development, test, production',
      })
      .default('development'),
    PORT: integerEnvVar({ defaultValue: 5000, min: 1, max: 65535 }),
    HOST: z
      .string({ error: 'must be a non-empty string' })
      .trim()
      .min(1, { error: 'must be a non-empty string' })
      .default('0.0.0.0'),
    MONGODB_URI: z
      .string({ error: 'is required and must be a string' })
      .trim()
      .min(1, { error: 'is required and must be non-empty' })
      .regex(MONGODB_URI_PATTERN, {
        error: 'must start with mongodb:// or mongodb+srv:// and include a host',
      }),
    MONGODB_MAX_POOL_SIZE: integerEnvVar({ defaultValue: 10, min: 1 }),
    MONGODB_MIN_POOL_SIZE: integerEnvVar({ defaultValue: 0, min: 0 }),
    MONGODB_SERVER_SELECTION_TIMEOUT_MS: integerEnvVar({ defaultValue: 5000, min: 1 }),
    MONGODB_CONNECT_TIMEOUT_MS: integerEnvVar({ defaultValue: 5000, min: 1 }),
    LOG_LEVEL: z
      .enum(['debug', 'info', 'warn', 'error'], {
        error: 'must be one of debug, info, warn, error',
      })
      .default('info'),
    TRUST_PROXY_HOPS: integerEnvVar({ defaultValue: 1, min: 0 }),
    EVAL_ROUTES_ENABLED: z
      .enum(['', 'false', 'true'], {
        error: 'must be true, false or blank',
      })
      .optional()
      .transform((value) => value === 'true')
      .default(false),
    EVAL_TURN_BUDGET_MS: z
      .union([z.literal(''), integerEnvVar({ defaultValue: 25000, min: 1000, max: 25000 })])
      .optional()
      .transform((value) => (value === '' || value === undefined ? 25000 : value)),
  })
  .superRefine((config, context) => {
    if (config.MONGODB_MIN_POOL_SIZE > config.MONGODB_MAX_POOL_SIZE) {
      context.addIssue({
        code: 'custom',
        path: ['MONGODB_MIN_POOL_SIZE'],
        message: 'must be less than or equal to MONGODB_MAX_POOL_SIZE',
      });
    }
  });

/**
 * Convert validation issues into "VARIABLE_NAME: safe reason" lines.
 * Only static schema messages are used, so raw values, connection strings
 * and the original Zod error (with its input) never leak to callers/logs.
 */
function formatValidationError(error) {
  const entries = error.issues.map((issue) => {
    const variable = issue.path.length > 0 ? String(issue.path[0]) : 'CONFIG';
    return `${variable}: ${issue.message}`;
  });

  return new Error(`Invalid configuration:\n${entries.join('\n')}`);
}

/**
 * Validate the ten Phase 1 configuration variables from a plain env object.
 * Does not read process.env at module import and never echoes raw values.
 */
export function loadConfig(env = process.env) {
  const source = env ?? {};
  const raw = Object.fromEntries(CONFIG_KEYS.map((key) => [key, source[key]]));
  const parsed = configSchema.safeParse(raw);

  if (!parsed.success) {
    throw formatValidationError(parsed.error);
  }

  Object.defineProperties(parsed.data, {
    tms: { value: loadTmsConfig(source) },
    gemini: { value: loadGeminiConfig(source) },
    conversation: { value: loadConversationConfig(source) },
    browser: { value: loadBrowserConfig(source) },
  });
  return Object.freeze(parsed.data);
}
