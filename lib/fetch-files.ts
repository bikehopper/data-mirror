import path from 'node:path';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { fetchBlobToDisk } from './fetch-blob.ts';
import logger from './logger.ts';
import { FILES, type SourceDataFileType } from '../files.ts';

export const CHECKSUMS: Map<SourceDataFileType, string> = new Map();

export const DATA_PATH = path.join(process.cwd(), '/data');

let isUpdating = false;
export const updateFiles = async (): Promise<void> => {
  if (isUpdating) {
    return;
  }

  isUpdating = true;

  try{
    if (!existsSync(DATA_PATH)) {
      mkdirSync(DATA_PATH);
    } 
  } catch (e) {
    logger.error(`Failed to create data dir, reason ${e}`);
  }

  for (const [fileType, fileInfo] of Object.entries(FILES)) {
    const type = fileType as SourceDataFileType;
    try {
      const fileLocation = path.join(DATA_PATH, FILES[type].name);

      // Download file as `*.tmp` so we don't overwrite the existing known good file
      // Incase of mid-download network blips
      const tmpFile = `${fileLocation}.tmp`;
      const checksum = await fetchBlobToDisk(fileInfo.source, tmpFile,(value: string) => logger.info(value));
  
      CHECKSUMS.set(type, checksum);
  
      logger.info(`Finished updating ${type}`);
      // Intentionally using sync IO here
      // Avoid dealing with edge-cases of file-write being in-progress while a request comes in
      // Atomically update the file in place by removing teh old file, and renaming the temp file
      if (existsSync(fileLocation)) {
        rmSync(fileLocation);
      }
      renameSync(tmpFile, fileLocation);
    } catch (e) {
      logger.error(`Failed to download ${type}, reason ${e}`);
    }
  }

  isUpdating = false;
}
