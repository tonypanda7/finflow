const fs = require('fs');

const file = 'node_modules/react-native-get-sms-android/android/build.gradle';

if (!fs.existsSync(file)) {
  console.error('SMS Android Gradle file not found!');
  process.exit(1);
}

let content = fs.readFileSync(file, 'utf8');

if (content.includes('jcenter()')) {
  content = content.replace(/jcenter\(\)/g, 'mavenCentral()');
  fs.writeFileSync(file, content);
  console.log('Fixed react-native-get-sms-android Gradle repositories.');
} else {
  console.log('No jcenter() calls found. Nothing to fix.');
}
