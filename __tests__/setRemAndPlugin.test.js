const { setRem, ResponsiveRem } = require('../src/ResponsiveRem');
const RemPlugin = require('../src/RemPlugin').default;

describe('setRem stop() behaviour', () => {
  test('stop() returned by setRem removes resize listener effect', () => {
    // prepare environment: clientWidth 1440 => scale 1 => fontSize baseFontSize *1
    try {
      Object.defineProperty(document.documentElement, 'clientWidth', { value: 1440, configurable: true });
    } catch (e) {
      document.documentElement.clientWidth = 1440;
    }
    // ensure starting font size
    const stop = setRem({ baseWidth: 1440, baseFontSize: 16 });
    expect(document.documentElement.style.fontSize).toBe('16px');

    // change clientWidth and then stop the handler
    try {
      Object.defineProperty(document.documentElement, 'clientWidth', { value: 720, configurable: true });
    } catch (e) {
      document.documentElement.clientWidth = 720;
    }

    // call stop to remove listener
    stop();

    // dispatch resize - since listener removed, fontSize should stay the same (16px)
    window.dispatchEvent(new Event('resize'));
    expect(document.documentElement.style.fontSize).toBe('16px');
  });
});

describe('RemPlugin install behavior', () => {
  test('Vue3-like app gets $rem and $remStyles on config.globalProperties', () => {
    const remInstance = new ResponsiveRem({ baseFontSize: 16, _ssr: true });
    const app = { config: { globalProperties: {} } };

    RemPlugin.install(app, { remInstance });

    expect(typeof app.config.globalProperties.$rem).toBe('function');
    const out = app.config.globalProperties.$rem(16);
    expect(out).toBe('1rem');

    expect(typeof app.config.globalProperties.$remStyles).toBe('function');
    const styles = app.config.globalProperties.$remStyles({ width: 16 });
    expect(styles.width).toBe('1rem');
  });

  test('Vue2-like constructor gets $rem and $remStyles on prototype', () => {
    function Vue2() {}
    Vue2.prototype = {};

    const remInstance = new ResponsiveRem({ baseFontSize: 16, _ssr: true });

    RemPlugin.install(Vue2, { remInstance });

    expect(typeof Vue2.prototype.$rem).toBe('function');
    const out = Vue2.prototype.$rem(16);
    expect(out).toBe('1rem');

    expect(typeof Vue2.prototype.$remStyles).toBe('function');
    const styles = Vue2.prototype.$remStyles({ width: 16 });
    expect(styles.width).toBe('1rem');
  });
});
