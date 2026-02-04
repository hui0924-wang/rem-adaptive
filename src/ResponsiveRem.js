
/**
 * @typedef {Object} RemOptions
 * @property {number} [baseWidth=1440] 设计稿宽度（px）
 * @property {number} [baseFontSize=16] 根字体大小基准（px）
 * @property {number} [minScale=0.8]
 * @property {number} [maxScale=1.2]
 * @property {boolean} [convertNumericString=true] 是否把纯数字字符串（"16"）当作 px 处理
 * @property {Array<string>|Set<string>} [unitlessProps] 自定义无单位属性名（camelCase 或 kebab-case）
 */

/**
 * 设置 HTML 根字体大小，基于设计稿宽度和自适应比例。
 * 返回一个停止监听的函数（stop）。
 * @param {RemOptions} [options={}] 配置项
 * @returns {() => void} 停止监听并移除事件的函数
 */
function setRem(options = {}) {
  // SSR 保护：在非浏览器环境不做任何 DOM 操作
  if (typeof window === "undefined" || typeof document === "undefined") {
    return function stop() { };
  }

  const { baseWidth = 1440, baseFontSize = 16, minScale = 0.8, maxScale = 1.2 } = options;

  const setFontSize = () => {
    const scale = document.documentElement.clientWidth / baseWidth;
    const actualScale = Math.max(minScale, Math.min(scale, maxScale));
    document.documentElement.style.fontSize = `${baseFontSize * actualScale}px`;
    // 触发自定义事件通知其他模块
    const event = new Event("rem:update");
    window.dispatchEvent(event);
  };

  setFontSize();

  /* 监听窗口变化 */
  window.addEventListener("resize", setFontSize);

  /* 返回停止函数，便于在需要时移除监听 */
  return function stop() {
    window.removeEventListener("resize", setFontSize);
  };
}

/**
 * ResponsiveRem：管理全局 rem 大小并提供 px -> rem 转换工具
 *
 * 示例：
 * const rr = new ResponsiveRem({ baseWidth: 1440 });
 * rr.convertStyles({ width: 16, zIndex: 10 });
 *
 * @class
 */
class ResponsiveRem {
  // 默认的 unitless 列表（借鉴 React 的 unitlessNumbers）
  static defaultUnitless = [
    'animationIterationCount',
    'borderImageOutset',
    'borderImageSlice',
    'borderImageWidth',
    'boxFlex',
    'boxFlexGroup',
    'boxOrdinalGroup',
    'columnCount',
    'columns',
    'flex',
    'flexGrow',
    'flexPositive',
    'flexShrink',
    'flexNegative',
    'flexOrder',
    'gridRow',
    'gridColumn',
    'fontWeight',
    'lineHeight',
    'opacity',
    'order',
    'orphans',
    'widows',
    'zIndex',
    'zoom',
    'fillOpacity',
    'floodOpacity',
    'stopOpacity',
    'strokeDashoffset',
    'strokeOpacity',
    'strokeWidth'
  ];
  /**
   * @param {RemOptions} [options={}] - 同 setRem 的 options
   */
  constructor(options = {}) {
    this.options = options;
    // SSR 保护：仅在浏览器环境启动全局 rem 设置（会添加 resize 监听）并保存停止函数
    this._stop = null;
    this._updateHandler = null;
    //是否把纯数字字符串（"16"）当作像素处理并转换，默认 true 
    this.convertNumericString = options.convertNumericString !== false;

    // 合并用户自定义的 unitlessProps（支持数组或 Set），并规范化为 camelCase 
    const userUnitless = options.unitlessProps || [];
    const merged = new Set();
    // 使用静态默认列表，便于外部引用与测试覆盖
    const defaultUnitless = this.constructor.defaultUnitless || [];
    defaultUnitless.forEach((p) => merged.add(this._normalizePropName(p)));
    if (Array.isArray(userUnitless) || userUnitless instanceof Set) {
      for (const p of userUnitless) {
        merged.add(this._normalizePropName(p));
      }
    }
    this.unitlessProps = merged;
    // 支持显式的测试/SSR 标志：options._ssr === true 时视为无 DOM 环境
    if (!options._ssr && typeof window !== "undefined" && typeof document !== "undefined") {
      this._stop = setRem(options);
      this.rootSize = this.getRootFontSize() || (options.baseFontSize || 16);
      this._updateHandler = this.update.bind(this);
      this.init();
    } else {
      this.rootSize = options.baseFontSize || 16;
    }
  }

  /* 将 kebab-case 属性名转为 camelCase */
  _normalizePropName(prop) {
    if (!prop || typeof prop !== 'string') return prop;
    if (prop.indexOf('-') === -1) return prop;
    return prop.replace(/-([a-z])/g, (m, p1) => p1.toUpperCase());
  }
  /**
  * 获取 HTML 根字体大小（单位 px）
  * @returns {number} 根字体大小（px）
   */
  getRootFontSize() {
    const val = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return Number.isFinite(val) ? val : (this.options.baseFontSize || 16);
  }
  /**
   * 初始化监听器，监听自定义事件（用于手动触发更新），保存绑定引用以便后续移除
   */
  init() {
    if (typeof window === "undefined") return;
    if (!this._updateHandler) this._updateHandler = this.update.bind(this);
    window.addEventListener("rem:update", this._updateHandler);
  }

  /**
   * 手动触发更新（响应自定义事件 rem:update）
   * @returns {void}
   */
  update() {
    this.rootSize = this.getRootFontSize();
  }

  /**
   * 停止所有监听并清理资源
   */
  stop() {
    if (typeof window === "undefined") return;
    if (this._stop) {
      try {
        this._stop();
      } catch (e) {
        // ignore
      }
      this._stop = null;
    }

    if (this._updateHandler) {
      window.removeEventListener("rem:update", this._updateHandler);
      this._updateHandler = null;
    }
  }

  /**
   * 将像素值转换为 rem（基于当前 rootSize）。
   * 支持数字或字符串输入：数字、"16px"、"16"。
   * 对无法解析的输入原样返回。
   *
   * @param {number|string} px 像素值，支持数字、'16px'、'16' 等
   * @returns {string|number} 转换后的 rem 字符串（如 '1.25rem'）或原值
 */
  convert(px) {
    if (px == null) return px;
    let num = px;
    if (typeof px === 'string') {
      /* 如果带 px 单位 */
      if (px.trim().endsWith('px')) {
        num = parseFloat(px);
      } else if (/^[0-9.]+$/.test(px.trim())) {
        num = parseFloat(px);
      } else {
        /*  非 px 字符串（如 '1.5rem'）直接返回原值 */
        return px;
      }
    }

    if (typeof num !== 'number' || Number.isNaN(num)) return px;

    if (num === 0) return '0';

    return `${num / this.rootSize}rem`;
  }
  /**
  * 批量转换样式对象中的像素值为 rem。
  * - 数字类型（number）：如果为无单位属性则保留，否则转换为 rem。
  * - 字符串类型：'16px' -> 转换；纯数字字符串根据 convertNumericString 决定是否转换；其他保留。
  *
  * @param {Object<string, number|string>} styles 样式对象
  * @returns {Object<string, string|number>} 转换后的样式对象
   */
  convertStyles(styles) {
    const result = {};
    Object.keys(styles).forEach((key) => {
      const value = styles[key];
      const prop = this._normalizePropName(key);
      if (typeof value === "number") {
        if (this.unitlessProps && this.unitlessProps.has(prop)) {
          result[key] = value;
        } else {
          result[key] = this.convert(value);
        }
      } else if (typeof value === "string") {
        const v = value.trim();
        if (/^[0-9.]+px$/.test(v)) {
          result[key] = this.convert(v);
        }
        /* 纯数字字符串，根据 convertNumericString 决定是否转换 */
        else if (/^[0-9.]+$/.test(v)) {
          if (this.convertNumericString) {
            result[key] = this.convert(parseFloat(v));
          } else {
            result[key] = value;
          }
        } else {
          /* 其他（例如 '1.5rem'、'auto'、'10%' 等）保留原样 */
          result[key] = value;
        }
      } else {
        result[key] = value;
      }
    });
    return result;
  }

}
export { setRem, ResponsiveRem };
export default ResponsiveRem;