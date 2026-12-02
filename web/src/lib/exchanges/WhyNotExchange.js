import BaseExchange from './BaseExchange.js';

export default class WhyNotExchange extends BaseExchange {
  constructor({ request, account }) {
    super({ request, account, id: 'whynot' });
  }
}
