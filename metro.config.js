// Standard Expo metro config. Required by expo-doctor v1.19+ even when no
// customization is needed — without it, EAS pre-build fails with "Check for
// issues with Metro config". Extend below if you ever need custom resolvers,
// asset extensions, etc.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

module.exports = config;
