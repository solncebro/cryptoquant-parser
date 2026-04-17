import { pino, transport } from 'pino';
import type { TransportTargetOptions } from 'pino';

const betterStackToken = process.env.BETTERSTACK_TOKEN?.trim();
const betterStackEndpointRaw = process.env.BETTERSTACK_ENDPOINT?.trim();

function buildLogtailIngestUrl(hostnameOrUrl: string): string {
  const hasScheme = hostnameOrUrl.startsWith('https://') || hostnameOrUrl.startsWith('http://');

  if (hasScheme) {
    return hostnameOrUrl;
  }

  return `https://${hostnameOrUrl}`;
}

function createPinoTransport() {
  const targetList: TransportTargetOptions[] = [
    {
      target: 'pino-pretty',
      options: { destination: './logs/output.logs', mkdir: true, colorize: true },
    },
    {
      target: 'pino-pretty',
      options: { destination: process.stdout.fd, mkdir: true, colorize: true },
    },
  ];

  if (betterStackToken && betterStackEndpointRaw) {
    targetList.push({
      target: '@logtail/pino',
      options: {
        sourceToken: betterStackToken,
        options: { endpoint: buildLogtailIngestUrl(betterStackEndpointRaw) },
      },
    });
  }

  return transport({ targets: targetList });
}

const pinoTransport = createPinoTransport();

const pinoLogger = pino({}, pinoTransport);

function flushAndClosePinoLogger(): Promise<void> {
  const FLUSH_TIMEOUT_MS = 10_000;

  return new Promise<void>((resolve) => {
    const timeout = setTimeout(() => {
      resolve();
    }, FLUSH_TIMEOUT_MS);

    pinoLogger.flush(() => {
      pinoTransport.on('close', () => {
        clearTimeout(timeout);
        resolve();
      });

      pinoTransport.end();
    });
  });
}

export { pinoLogger, flushAndClosePinoLogger };
