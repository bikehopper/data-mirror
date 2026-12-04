import { ELEVATORS_CSV_URL, GTFS_URL, OSM_PBF_URL, REGION_CONFIG_URL } from '../env.ts';
import path from 'node:path';
import fs, { existsSync, mkdirSync, rmSync } from 'node:fs';
import { calcChecksum } from './calc-checksum.ts';
import { fetchBlob } from './fetch-blob.ts';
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
      const buff = await fetchBlob(fileInfo.source, (value: string) => logger.info(value));
  
      CHECKSUMS.set(type, calcChecksum(buff));
  
      logger.info(`Finished updating ${type}`);
      // Intentionally using sync IO here
      // Avoid dealing with edge-cases of file-write being in-progress while a request comes in
      const fileLocation = path.join(DATA_PATH, FILES[type].name);
      // clear existing 
      if (existsSync(fileLocation)) {
        rmSync(fileLocation);
      }
  
      // make new version
      fs.writeFileSync(fileLocation, buff);
    } catch (e) {
      logger.error(`Failed to download ${type}, reason ${e}`);
    }
  }

  isUpdating = false;
}
