import BaseExchange from './BaseExchange.js';

export default class FswapExchange extends BaseExchange {
  constructor({ request, account }) {
    super({ request, account, id: 'fswap' });
  }
}
