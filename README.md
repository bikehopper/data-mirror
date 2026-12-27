# data-mirror

Basic Node server that mirrors the GTFS and OSM PBF files that act as the source of truth for data in other services.

# Setup

Use `nvm` https://github.com/nvm-sh/nvm to install the appropriate NodeJS version.
```
$ nvm install
```
```
$ nvm use
```
This will automatically use the correct Node version defined in `.nvmrc`, you can also install that node version manually

# Env Vars

If setting up for the Bay Area, set the following env vars:

```
API_511_KEY=<API key obtained from https://511.org/>
```
and optionally if you want to mirror gtfs-rt feeds, you will need a pool of api keys from 511.org.
This is set as a comma separated list
```
API_511_KEY_POOL=<key1>,<key2>,<key3>
```

If setting up for a different region, you need the full url's for both GTFS and OSM data

```
GTFS_URL=<full url where you can GET a gtfs.zip file>
OSM_PBF_URL=<full url where you can GET a osm pbf file>
```

# Building

The server runs .ts directly in node, no building required:
To run typecheck:
```
npm run build
```
To start the server: 
```
npm run start
```

The cli tool for syncing data requires building since node26 doesnt execute .ts files under `/node_modules`

Build the cli using:
``
npm run build:cli
```
then run
```
npm publish
```
to publish the built cli to npm.