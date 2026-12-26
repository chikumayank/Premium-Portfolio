import {Config} from '@remotion/cli/config';
import fs from 'fs';
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(94);
if (fs.existsSync('/opt/pw-browsers/chromium_headless_shell')) Config.setBrowserExecutable('/opt/pw-browsers/chromium_headless_shell');
