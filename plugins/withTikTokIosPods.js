const { withDangerousMod, createRunOncePlugin } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const POST_INSTALL_SNIPPET = `
    # TikTok Business SDK: modular headers for Swift bridge (TikTokBusiness pod)
    installer.pods_project.targets.each do |target|
      next unless ['TikTokBusinessSDK', 'TikTokBusiness'].include?(target.name)

      target.build_configurations.each do |config|
        config.build_settings['DEFINES_MODULE'] = 'YES'
      end
    end`;

/**
 * Patches Podfile post_install for TikTok Business SDK modular headers.
 */
function withTikTokIosPods(config) {
  return withDangerousMod(config, [
    'ios',
    async (config) => {
      const podfilePath = path.join(config.modRequest.platformProjectRoot, 'Podfile');
      let contents = fs.readFileSync(podfilePath, 'utf8');

      if (!contents.includes('TikTok Business SDK: modular headers')) {
        contents = contents.replace(
          /react_native_post_install\([\s\S]*?\)\n/,
          (match) => `${match}${POST_INSTALL_SNIPPET}\n`
        );
        fs.writeFileSync(podfilePath, contents);
      }

      return config;
    },
  ]);
}

module.exports = createRunOncePlugin(withTikTokIosPods, 'with-tiktok-ios-pods');
