// npm installs the parser's compatible TypeScript peer here alongside ts-api-utils.
// A direct compiler pin would let lint upgrades diverge from the supported API.
export { default } from 'typescript-eslint';
