import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
if (!fs.existsSync(manifestPath)) {
  console.error('AndroidManifest.xml not found at:', manifestPath);
  process.exit(1);
}

let xml = fs.readFileSync(manifestPath, 'utf8');

const requiredEntries = [
  '<uses-permission android:name="android.permission.CAMERA" />',
  '<uses-feature android:name="android.hardware.camera" android:required="true" />',
  '<uses-feature android:name="android.hardware.camera.front" android:required="false" />',
  '<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />',
  '<uses-feature android:name="android.hardware.camera.flash" android:required="false" />',
  '<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />',
  '<uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />',
  '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />',
  '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />'
];

const missing = requiredEntries.filter((entry) => {
  const attrMatch = entry.match(/android:name="([^"]+)"/);
  return attrMatch && !xml.includes(attrMatch[1]);
});

if (missing.length > 0) {
  const block = '    <!-- Selfie Camera Studio Required Permissions -->\n    ' + missing.join('\n    ') + '\n';
  xml = xml.replace(/<application\b/, `${block}\n    <application`);
}

if (!xml.includes('android:requestLegacyExternalStorage')) {
  xml = xml.replace('<application', '<application\n        android:requestLegacyExternalStorage="true"');
}

fs.writeFileSync(manifestPath, xml, 'utf8');
console.log('Configured AndroidManifest.xml with required Camera & MediaStore permissions.');
