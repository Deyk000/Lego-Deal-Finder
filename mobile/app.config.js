module.exports = ({ config }) => ({
  ...config,
  platforms: process.env.EXPO_PUBLIC_DESIGN_REVIEW === '1' ? ['android', 'ios', 'web'] : config.platforms,
});
