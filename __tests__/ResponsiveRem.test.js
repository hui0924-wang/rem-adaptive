const { ResponsiveRem, setRem } = require('../src/ResponsiveRem');

describe('ResponsiveRem basic behavior', () => {
  let rr;
  beforeEach(() => {
    // JSDOM environment provided by Jest; set root font size manually
    document.documentElement.style.fontSize = '16px';
    // Ensure clientWidth matches baseWidth so scale == 1 in tests (避免 minScale 限制)
    try {
      Object.defineProperty(document.documentElement, 'clientWidth', { value: 1440, configurable: true });
    } catch (e) {
      // ignore in environments that don't allow redefining
      document.documentElement.clientWidth = 1440;
    }
    // also set window.innerWidth for completeness
    if (typeof window !== 'undefined') window.innerWidth = 1440;
    rr = new ResponsiveRem({ baseFontSize: 16 });
  });

  afterEach(() => {
    if (rr && typeof rr.stop === 'function') rr.stop();
    rr = null;
    document.documentElement.style.fontSize = '';
  });

  test('convert number to rem', () => {
    const out = rr.convert(16);
    expect(out).toBe('1rem');
  });

  test('convert "16px" to rem', () => {
    const out = rr.convert('16px');
    expect(out).toBe('1rem');
  });

  test('keep unitless numeric props', () => {
    const styles = rr.convertStyles({ zIndex: 10, opacity: 0.5, width: 16 });
    expect(styles.zIndex).toBe(10);
    expect(styles.opacity).toBe(0.5);
    expect(styles.width).toBe('1rem');
  });

  test('respect convertNumericString option', () => {
    const rr2 = new ResponsiveRem({ baseFontSize: 16, convertNumericString: false });
    const styles = rr2.convertStyles({ padding: '16' });
    expect(styles.padding).toBe('16');
    rr2.stop();
  });

  test('kebab-case property names are normalized and respect unitless props', () => {
    // line-height is unitless in default list
    const styles = rr.convertStyles({ 'line-height': 32, 'margin-top': '16px' });
    // line-height should be preserved as number
    expect(styles['line-height']).toBe(32);
    // margin-top should be converted to rem
    expect(styles['margin-top']).toBe('1rem');
  });

  test('stop() removes listeners (calls removeEventListener)', () => {
    const originalRemove = window.removeEventListener;
    const calls = [];
    window.removeEventListener = function (event, handler) {
      calls.push(event);
      return originalRemove.call(this, event, handler);
    };

    try {
      const local = new ResponsiveRem({ baseFontSize: 16 });
      local.stop();
      // expect at least two removals: 'resize' and 'rem:update'
      expect(calls).toEqual(expect.arrayContaining(['resize', 'rem:update']));
    } finally {
      window.removeEventListener = originalRemove;
    }
  });

  test('rem:update event updates rootSize', () => {
    // set a new root font size and dispatch event
    document.documentElement.style.fontSize = '18px';
    window.dispatchEvent(new Event('rem:update'));
    // allow the handler to run (it's synchronous)
    expect(rr.rootSize).toBe(18);
  });
});

describe('ResponsiveRem SSR behavior', () => {
  test('constructing without window/document uses baseFontSize', () => {
    const { ResponsiveRem: SSRResponsiveRem } = require('../src/ResponsiveRem');
    const inst = new SSRResponsiveRem({ baseFontSize: 20, _ssr: true });
    expect(inst.rootSize).toBe(20);
    if (typeof inst.stop === 'function') inst.stop();
  });
});
