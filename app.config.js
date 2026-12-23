const { dark } = require('./src/theme/screen-backgrounds.json');

module.exports = ({ config }) => ({
  ...config,
  plugins: config.plugins.map((plugin) => {
    if (!Array.isArray(plugin) || plugin[0] !== 'expo-splash-screen') return plugin;
    const [name, options] = plugin;
    return [name, { ...options, dark: { image: options.image, backgroundColor: dark } }];
  }),
});
