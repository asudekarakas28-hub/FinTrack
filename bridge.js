const { execSync } = require('child_process');

try {
  console.log('Starting...');
  execSync('python scratch-read-pdf.py', { stdio: 'inherit' });
  console.log('Success!');
} catch (error) {
  console.error('Error:', error.message);
}
