/// <reference types="vite/client" />

/** 构建时由 vite.config.ts 注入 */
declare const __APP_VERSION__: string;
/** 当前构建对应的 git 短提交号，取不到时为 "unknown" */
declare const __GIT_COMMIT__: string;
/** 当前提交的时间（ISO），取不到时为空串 */
declare const __GIT_DATE__: string;
