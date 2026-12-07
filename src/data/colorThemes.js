// Colour presets for the consent banner. Keep in step with
// server/src/data/colorThemes.js, which validates what gets saved.

export const LIGHT = {
  notice: {
    background: '#ffffff',
    border: '#f4f4f4',
    title: '#212121',
    text: '#212121',
    acceptBackground: '#1863dc',
    acceptText: '#ffffff',
    acceptBorder: '#1863dc',
    rejectBackground: '#1863dc',
    rejectText: '#ffffff',
    rejectBorder: '#1863dc',
    customiseBackground: '#ffffff',
    customiseText: '#1863dc',
    customiseBorder: '#1863dc'
  },
  preference: {
    background: '#ffffff',
    border: '#f4f4f4',
    title: '#212121',
    text: '#212121',
    toggleOn: '#1863dc',
    toggleOff: '#d0d5d2',
    acceptBackground: '#1863dc',
    acceptText: '#ffffff',
    acceptBorder: '#1863dc',
    rejectBackground: '#ffffff',
    rejectText: '#1863dc',
    rejectBorder: '#1863dc',
    saveBackground: '#ffffff',
    saveText: '#1863dc',
    saveBorder: '#1863dc'
  },
  revisit: {
    background: '#0056a7',
    icon: '#ffffff'
  }
};

export const DARK = {
  notice: {
    background: '#212121',
    border: '#3a3a3a',
    title: '#ffffff',
    text: '#e0e0e0',
    acceptBackground: '#1863dc',
    acceptText: '#ffffff',
    acceptBorder: '#1863dc',
    rejectBackground: '#1863dc',
    rejectText: '#ffffff',
    rejectBorder: '#1863dc',
    customiseBackground: '#212121',
    customiseText: '#ffffff',
    customiseBorder: '#ffffff'
  },
  preference: {
    background: '#212121',
    border: '#3a3a3a',
    title: '#ffffff',
    text: '#e0e0e0',
    toggleOn: '#1863dc',
    toggleOff: '#5c5c5c',
    acceptBackground: '#1863dc',
    acceptText: '#ffffff',
    acceptBorder: '#1863dc',
    rejectBackground: '#212121',
    rejectText: '#ffffff',
    rejectBorder: '#ffffff',
    saveBackground: '#212121',
    saveText: '#ffffff',
    saveBorder: '#ffffff'
  },
  revisit: {
    background: '#1863dc',
    icon: '#ffffff'
  }
};

export const THEME_PRESETS = { light: LIGHT, dark: DARK };

// Labels for the colour pickers, grouped the way the Colours tab shows them.
export const COLOR_SECTIONS = [
  {
    key: 'notice',
    label: 'Cookie Notice',
    groups: [
      { label: 'Banner', fields: [['background', 'Background'], ['border', 'Border'], ['title', 'Title'], ['text', 'Message']] },
      { label: '"Accept All" button', fields: [['acceptBackground', 'Background'], ['acceptText', 'Text'], ['acceptBorder', 'Border']] },
      { label: '"Reject All" button', fields: [['rejectBackground', 'Background'], ['rejectText', 'Text'], ['rejectBorder', 'Border']] },
      { label: '"Customise" button', fields: [['customiseBackground', 'Background'], ['customiseText', 'Text'], ['customiseBorder', 'Border']] },
    ],
  },
  {
    key: 'preference',
    label: 'Preference Centre',
    groups: [
      { label: 'Panel', fields: [['background', 'Background'], ['border', 'Border'], ['title', 'Title'], ['text', 'Text']] },
      { label: 'Toggle', fields: [['toggleOn', 'On'], ['toggleOff', 'Off']] },
      { label: '"Accept All" button', fields: [['acceptBackground', 'Background'], ['acceptText', 'Text'], ['acceptBorder', 'Border']] },
      { label: '"Reject All" button', fields: [['rejectBackground', 'Background'], ['rejectText', 'Text'], ['rejectBorder', 'Border']] },
      { label: '"Save My Preferences" button', fields: [['saveBackground', 'Background'], ['saveText', 'Text'], ['saveBorder', 'Border']] },
    ],
  },
  {
    key: 'revisit',
    label: 'Revisit Consent Button',
    groups: [{ label: 'Button', fields: [['background', 'Background'], ['icon', 'Icon']] }],
  },
];

// { notice: { acceptBackground: '#..' } } -> { '--cky-notice-accept-background': '#..' }.
// The preview and server/public/banner.js both style the banner from these.
export function colorsToCssVars(colors) {
  const vars = {};
  COLOR_SECTIONS.forEach(({ key: section }) => {
    Object.entries(colors[section] || {}).forEach(([key, value]) => {
      vars[`--cky-${section}-${key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`] = value;
    });
  });
  return vars;
}
