import { ResponsiveRem } from "./ResponsiveRem.js";

const RemPlugin = {
  install(appOrVue, options = {}) {
    /* 支持传入已有实例（例如在测试或外部创建时复用） */
    const rem = options.remInstance || new ResponsiveRem(options);

    /*  Vue 3 的插件机制 */
    if (isVue3(appOrVue)) {
      appOrVue.config.globalProperties.$rem = rem.convert.bind(rem);
      appOrVue.config.globalProperties.$remStyles = rem.convertStyles.bind(rem);

      // appOrVue.provide("htmlFontSize", rem.rootSize);

      // appOrVue.mixin({
      //   data() {
      //     return {
      //       htmlFontSize: rem.rootSize,
      //     };
      //   },
      //   mounted() {
      //     const updateFontSize = () => {
      //       this.htmlFontSize = rem.rootSize;
      //     };

      //     window.addEventListener("resize", updateFontSize);
      //     window.addEventListener("rem:update", updateFontSize);

      //     this.$once("hook:beforeUnmount", () => {
      //       window.removeEventListener("resize", updateFontSize);
      //       window.removeEventListener("rem:update", updateFontSize);
      //     });
      //   },
      // });
    }
    /* Vue 2 的插件机制 */
    else {
      appOrVue.prototype.$rem = rem.convert.bind(rem);
      appOrVue.prototype.$remStyles = rem.convertStyles.bind(rem);

      // appOrVue.mixin({
      //   data() {
      //     return {
      //       htmlFontSize: rem.rootSize,
      //     };
      //   },
      //   mounted() {
      //     const updateFontSize = () => {
      //       this.htmlFontSize = rem.rootSize;
      //     };

      //     window.addEventListener("resize", updateFontSize);
      //     window.addEventListener("rem:update", updateFontSize);

      //     this.$once("hook:beforeDestroy", () => {
      //       window.removeEventListener("resize", updateFontSize);
      //       window.removeEventListener("rem:update", updateFontSize);
      //     });
      //   },
      // });
    }
  },
};





/**
 * 判断是否是 Vue 3
 * Vue 3 的 app 实例有 `config` 属性且是对象
 * Vue 2 的 Vue 构造函数没有 app.config
 */
function isVue3(appOrVue) {
  return Boolean(appOrVue && typeof appOrVue === 'object' && 'config' in appOrVue && appOrVue.config && typeof appOrVue.config === 'object');
}

export default RemPlugin;