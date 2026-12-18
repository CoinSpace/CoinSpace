<script>
import {
  Amount,
  errors,
} from '@coinspace/cs-common';

import { CsWallet } from '@coinspace/cs-common';

import CsButton from '../../components/CsButton.vue';
import CsButtonGroup from '../../components/CsButtonGroup.vue';
import CsCryptoLogo from '../../components/CsCryptoLogo.vue';
import CsFormDropdown from '../../components/CsForm/CsFormDropdown.vue';
import CsFormGroup from '../../components/CsForm/CsFormGroup.vue';
import CsFormTextareaReadonly from '../../components/CsForm/CsFormTextareaReadonly.vue';
import CsStep from '../../components/CsStep.vue';
import MainLayout from '../../layouts/MainLayout.vue';
import TickIcon from '../../assets/svg/tick.svg';

import { CardNoFundsError } from '../../lib/account/Cards.js';
import { onShowOnHide } from '../../lib/mixins.js';

export default {
  components: {
    MainLayout,
    CsFormTextareaReadonly,
    CsFormDropdown,
    CsButton,
    CsButtonGroup,
    CsCryptoLogo,
    CsFormGroup,
    TickIcon,
  },
  extends: CsStep,
  mixins: [onShowOnHide],
  async onShow() {
    this.isLoading = true;
    this.errors = {};
    const wallet = this.$account.wallet(this.crypto._id);

    this.updateStorage({
      // cache price for all steps
      price: await this.$account.market.getPrice(this.crypto._id, this.$currency),
      pricePlatform: await this.$account.market.getPrice(this.platform._id, this.$currency),
      priceUSD: wallet?.isCsFeeSupported ?
        await this.$account.market.getPrice(wallet.crypto._id, 'USD') : undefined,
      address: this.$account.cards.getDepositAddress(this.crypto._id),
      gasLimit: wallet?.isGasLimitSupported ? wallet.gasLimit : undefined,
      feeRate: wallet?.isFeeRatesSupported ? CsWallet.FEE_RATE_DEFAULT : undefined,
      crypto: this.crypto,
      platform: this.platform,
    });
    if (wallet) {
      if (![CsWallet.STATE_LOADED, CsWallet.STATE_LOADING].includes(wallet.state)) {
        await wallet.cleanup();
        await wallet.load();
      }
      if (wallet.isFeeRatesSupported) await wallet.loadFeeRates();
    }
    this.isLoading = false;
  },
  data() {
    return {
      isLoading: false,
      agreement: false,
      errors: {},
    };
  },
  computed: {
    crypto() {
      return this.storage.crypto || this.$account.cryptoDB.get('tether@ethereum');
    },
    platform() {
      return this.storage.platform || this.$account.cryptoDB.platform('ethereum');
    },
  },
  methods: {
    async confirm() {
      this.isLoading = true;
      this.errors = {};
      try {
        const wallet = this.$account.wallet(this.crypto._id);
        if (!wallet) throw new CardNoFundsError();

        const amount = Amount.fromString(this.storage.product.price, this.crypto.decimals);
        await wallet.validateAmount({
          address: this.storage.address,
          feeRate: this.storage.feeRate,
          gasLimit: this.storage.gasLimit,
          amount,
          price: this.storage.priceUSD,
        });
        const fee = await wallet.estimateTransactionFee({
          address: this.storage.address,
          feeRate: this.storage.feeRate,
          gasLimit: this.storage.gasLimit,
          amount,
          price: this.storage.priceUSD,
        });

        this.updateStorage({
          amount,
          fee,
          cardAction: 'buy',
        });
        this.next('confirm');
      } catch (err) {
        this.handleError(err);
      } finally {
        this.isLoading = false;
      }
    },
    handleError(err) {
      if (err instanceof CardNoFundsError) {
        this.errors['from'] = this.$t('No funds. Buy or receive {symbol} to continue.', {
          symbol: this.crypto.symbol,
        });
        return;
      }
      if (err instanceof errors.SmallAmountError) {
        this.errors['amount'] = this.$t('Value is too small, minimum {amount} {symbol}', {
          amount: err.amount,
          symbol: this.crypto.symbol,
        });
        return;
      }
      if (err instanceof errors.BigAmountError) {
        this.errors['amount'] = this.$t('Value is too big, maximum {amount} {symbol} (incl. fee)', {
          amount: err.amount,
          symbol: this.crypto.symbol,
        });
        return;
      }
      if (err instanceof errors.BigAmountConfirmationPendingError) {
        // eslint-disable-next-line max-len
        this.errors['amount'] = this.$t('Some funds are temporarily unavailable. To send this transaction, you will need to wait for your pending transactions to be confirmed first. Available {amount} {symbol}', {
          amount: err.amount,
          symbol: this.crypto.symbol,
        });
        return;
      }
      if (err instanceof errors.InsufficientCoinForTransactionFeeError) {
        this.errors['amount'] = this.$t('Insufficient funds to pay the transaction fee. Required {amount} {symbol}', {
          amount: err.amount,
          symbol: this.platform.symbol,
        });
        return;
      }
      console.error(err);
    },
  },
};
</script>

<template>
  <MainLayout
    :title="$t('Buy card')"
    :description="storage.product.name"
  >
    <CsFormGroup class="&__content">
      <CsFormDropdown
        label="From"
        :error="errors['from']"
        :value="crypto.name"
        @click="next('source')"
      >
        <template #before>
          <CsCryptoLogo
            :crypto="crypto"
            :platform="platform"
          />
        </template>
      </CsFormDropdown>
      <CsFormTextareaReadonly
        :label="$t('Amount')"
        :error="errors['amount']"
        :value="`${storage.product.price} ${crypto.symbol}`"
      />
    </CsFormGroup>

    <CsButtonGroup>
      <label class="&__agreement">
        <input
          v-model="agreement"
          type="checkbox"
          value="terms"
          class="&__default-checkbox"
        >
        <div class="&__checkbox">
          <TickIcon class="&__check" />
        </div>
        <!-- eslint-disable-next-line max-len -->
        {{ $t('I agree to the immediate issuance of the virtual card and acknowledge that I lose my 14-day right of withdrawal once the card is issued.') }}
      </label>
      <CsButton
        type="primary"
        :isLoading="isLoading"
        :disabled="agreement === false"
        @click="confirm"
      >
        {{ $t('Continue') }}
      </CsButton>
    </CsButtonGroup>
  </MainLayout>
</template>

<style lang="scss">
  .#{ $filename } {
    $self: &;

    &__content {
      flex-grow: 1;
    }

    &__agreement {
      @include text-sm;
      position: relative;
      display: flex;
      align-items: flex-start;
      cursor: pointer;
      gap: var(--spacing-md);
    }

    &__default-checkbox {
      position: absolute;
      opacity: 0;
      pointer-events: none;
      &:checked ~ #{ $self }__checkbox {
        border: none;
        background-color: var(--color-primary-brand);
        #{ $self }__check {
          display: block;
        }
      }
    }

    &__checkbox {
      display: flex;
      width: var(--spacing-md);
      height: var(--spacing-md);
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--color-neutral);
      border-radius: 0.25rem;
      margin-top: var(--spacing-2xs);
    }

    &__check {
      display: none;
      width: var(--spacing-md);
      height: var(--spacing-md);

      [stroke] {
        stroke: var(--color-primary-button-text);
      }
    }
  }
</style>
