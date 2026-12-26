// 网站上的素材带内容指纹，浏览器可以一直缓存，更新后只重下变过的文件。对照表由 tools/site.mjs 写进页面
export const at = path => globalThis.FILES?.[path] || path;
