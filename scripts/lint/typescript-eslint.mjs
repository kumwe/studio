// The parser and ts-api-utils use the TypeScript 6 compiler API. Resolve both from this
// private workspace so that the main build and corpus checks can use TypeScript 7.
export { default } from 'typescript-eslint';
