#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const projectRoot = path.resolve(__dirname, '..');
const watchTargets = [
  path.join(projectRoot, 'app'),
  path.join(projectRoot, 'main.js'),
  path.join(projectRoot, 'main.mac.js'),
  path.join(projectRoot, 'package.json')
];

let timeout = null;
const DEBOUNCE_MS = 2000;

function log(...args) {
  console.log('[watch-and-build]', ...args);
}

function runBuild() {
  log('Change detected. Starting build: npm run dist:mac:arm64');
  const cmd = spawn('sh', ['-c', 'rm -rf dist && npm run dist:mac:arm64'], {
    cwd: projectRoot,
    stdio: 'inherit',
    env: process.env
  });

  cmd.on('close', (code) => {
    if (code === 0) {
      log('Build finished successfully.');
    } else {
      log('Build exited with code', code);
    }
  });
}

function scheduleBuild() {
  if (timeout) clearTimeout(timeout);
  timeout = setTimeout(runBuild, DEBOUNCE_MS);
}

function watchPath(target) {
  try {
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      // Use recursive watch on macOS; fallback to non-recursive where unsupported
      const watcher = fs.watch(target, { recursive: true }, (eventType, filename) => {
        log('FS event', eventType, filename || target);
        scheduleBuild();
      });
      log('Watching directory:', target);
    } else {
      const watcher = fs.watch(target, (eventType, filename) => {
        log('FS event', eventType, filename || target);
        scheduleBuild();
      });
      log('Watching file:', target);
    }
  } catch (err) {
    log('Failed to watch path', target, err.message);
  }
}

log('Starting watch-and-build. Targets:', watchTargets);
watchTargets.forEach(watchPath);

// Run an initial build on startup so the watcher creates a DMG immediately
runBuild();
