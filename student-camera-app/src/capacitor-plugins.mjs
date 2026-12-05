import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Camera } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';

import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadString,
  getDownloadURL
} from 'firebase/storage';

window.SCSNativePlugins = {
  Capacitor,
  App,
  Camera,
  Filesystem,
  Directory
};

window.SCSFirebaseSDK = {
  initializeApp,
  getApps,
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  serverTimestamp,
  getStorage,
  ref,
  uploadString,
  getDownloadURL
};
