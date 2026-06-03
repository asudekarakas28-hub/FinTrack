const fs = require('fs');

const logFile = 'C:\\Users\\asude\\.gemini\\antigravity\\brain\\4c161c20-085a-430f-926d-9dea17df4f28\\.system_generated\\logs\\overview.txt';
if (fs.existsSync(logFile)) {
  const content = fs.readFileSync(logFile, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    if (line.toLowerCase().includes('grafik') || line.toLowerCase().includes('grafiği')) {
      console.log(`Line ${idx + 1}: ${line.substring(0, 1000)}`);
    }
  });
}
