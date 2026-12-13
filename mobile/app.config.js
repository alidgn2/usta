const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  const file = process.env.GOOGLE_SERVICES_JSON || './google-services.json';
  const resolved = path.resolve(__dirname, file);
  if (!fs.existsSync(resolved)) {
    if (process.env.EAS_BUILD_PLATFORM === 'android' || process.env.GOOGLE_SERVICES_JSON) {
      throw new Error('Android build requires the PRISKOČI google-services.json file.');
    }
    return config;
  }
  const services = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  if (
    services.project_info?.project_id !== 'priskoci-3c800' ||
    !services.client?.some((c) => c.client_info?.android_client_info?.package_name === config.android.package)
  ) {
    throw new Error('Unexpected Firebase project or Android package.');
  }
  return { ...config, android: { ...config.android, googleServicesFile: file } };
};
