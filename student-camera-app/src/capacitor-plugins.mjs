import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Camera } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Media } from '@capacitor-community/media';

window.SCSNativePlugins = {
  Capacitor,
  App,
  Camera,
  Filesystem,
  Directory,
  Media
};
