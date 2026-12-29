const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

module.exports = (config) =>
  withAndroidStyles(config, (config) => {
    // This plugin must be listed before the picker plugin because Expo runs mods in reverse order.
    const datePickerTheme = config.modResults.resources.style?.find(
      (style) => style.$.name === 'DatePickerDialogTheme',
    );

    if (!datePickerTheme) {
      throw new Error('DatePickerDialogTheme was not created by the date picker plugin.');
    }

    datePickerTheme.$.parent = 'android:style/Theme.Material.Dialog.Alert';
    config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
      add: true,
      parent: { name: 'DatePickerDialogTheme' },
      name: 'android:colorAccent',
      value: '@color/datePicker_colorAccent',
    });

    return config;
  });
