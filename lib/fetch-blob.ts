import { spawn } from 'node:child_process';
import { calcChecksumStreamed } from './calc-checksum.ts';

export const fetchBlobInMemory = async (url: string, logger: (msg: string) => void, skipProgress: boolean = false): Promise<Buffer> => {
  logger(`Dowloading from ${url}`);

  const res = await fetch(url);
  if (res.status === 200) {
    const binary = await res.arrayBuffer();
    return Buffer.from(binary);
  } else {
    throw new Error(`Fetch from ${url} failed with status code ${res.status}`);
  }
}

export const fetchBlobToDisk = async (url: string, fileLocation: string, logger: (msg: string) => void): Promise<string> => {
  logger(`Dowloading from ${url} to ${fileLocation}`);

  // Throttle logs by not logging the same progress number multiple times
  let lastReportedProgress: string = '';
  const logProgress = (logLine: string): void => {
    const progress = extractCurlProgress(logLine);
    if (progress != null && progress !== lastReportedProgress) {
      lastReportedProgress = progress;
      logger(progress);
    }
  };

  await new Promise<void>((resolve, reject) => {
    const curlProc = spawn(
      'curl',
      [
        '-#', // minimal progress updates to console
        '-L', // follow redirects, for geofabrik
        '-f', // return non-zero exit code on 4XX and 5XX
        '-o', fileLocation, // stream to disk
        url,
      ]
    );

    // Pipe logs for debugging
    curlProc.stdout.on('data', (data) => {
      logProgress(`${data}`);
    });

    curlProc.stderr.on('data', (data) => {
      logProgress(`${data}`);
    });

    curlProc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(`curl exited with error code ${code}`);
      }
    });
  });

  return calcChecksumStreamed(fileLocation);
}

function extractCurlProgress(logLine: string): string | null {
  const endIdx = logLine.indexOf('%');
  if (endIdx !== -1) {
    return logLine.substring(endIdx-4, endIdx).trim();
  } else {
    return null;
  }
}
