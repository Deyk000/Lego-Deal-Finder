module.exports = ({ config }) => {
  const api = process.env.EXPO_PUBLIC_BRICKWATCH_API_URL;
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  const googleServicesFile = process.env.BRICKWATCH_GOOGLE_SERVICES_JSON;
  if (api && (!api.startsWith('https://') || api.endsWith('/'))) {
    throw new Error('Use an HTTPS Brickwatch API origin without a trailing slash.');
  }

  return {
    ...config,
    platforms: process.env.EXPO_PUBLIC_DESIGN_REVIEW === '1' ? ['android', 'ios', 'web'] : config.platforms,
    android: {
      ...config.android,
      ...(googleServicesFile ? {googleServicesFile} : {}),
    },
    extra: {
      ...config.extra,
      ...(projectId ? {eas: {...config.extra?.eas, projectId}} : {}),
    },
  };
};
