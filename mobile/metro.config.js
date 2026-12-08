const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
if (process.env.EXPO_PUBLIC_DESIGN_REVIEW !== '1') {
  config.resolver.resolveRequest = (context, name, platform) => context.resolveRequest(
    context,
    name === './fixtures' && context.originModulePath === path.join(__dirname, 'review/shop/Shop.js')
      ? './liveData'
      : name,
    platform
  );
}
module.exports = config;
