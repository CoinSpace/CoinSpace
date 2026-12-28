<script>
import CsButton from '../../components/CsButton.vue';
import CsFormGroup from '../../components/CsForm/CsFormGroup.vue';
import CsFormInput from '../../components/CsForm/CsFormInput.vue';
import CsStep from '../../components/CsStep.vue';
import MainLayout from '../../layouts/MainLayout.vue';
import { isValidEmail } from '../../lib/helpers.js';
import { onShowOnHide } from '../../lib/mixins.js';

export default {
  components: {
    MainLayout,
    CsButton,
    CsFormGroup,
    CsFormInput,
  },
  extends: CsStep,
  mixins: [onShowOnHide],
  async onShow() {
    if (this.args?.errors) {
      this.errors = this.args?.errors;
    }
  },
  data() {
    return {
      isLoading: false,
      errors: {},
      email: this.storage.kyc.email,
      phone: `+${this.storage.kyc.phoneAreaCode || ''} ${this.storage.kyc.phoneNumber || ''}`.trim(),
    };
  },
  methods: {
    async parsePhone(value) {
      const { parsePhoneNumberFromString } = await import('libphonenumber-js');
      const phoneNumber = parsePhoneNumberFromString(value.startsWith('+') ? value : `+${value}`);
      return phoneNumber?.isValid() ? phoneNumber : undefined;
    },
    async formatPhone() {
      const value = this.phone;
      if (!/\d/.test(value || '')) return;
      const phoneNumber = await this.parsePhone(value);
      if (this.phone !== value) return;
      if (phoneNumber) {
        this.phone = phoneNumber.formatInternational();
      } else {
        this.errors.phone = this.$t('Invalid value');
      }
    },
    async confirm() {
      this.isLoading = true;
      try {
        if (this.errors.email) return;
        if (!isValidEmail(this.email)) {
          return this.errors.email = this.$t('Invalid email');
        }
        const phoneNumber = await this.parsePhone(this.phone);
        if (!phoneNumber) {
          return this.errors.phone = this.$t('Invalid value');
        }
        this.updateStorage({
          kyc: {
            ...this.storage.kyc,
            email: this.email,
            phoneNumber: phoneNumber.nationalNumber,
            phoneAreaCode: phoneNumber.countryCallingCode,
          },
        });
        const countryCode = await this.$account.cards.getCountryCode();
        this.next('kycAddress', { countryCode });
      } catch (err) {
        console.error(err);
      } finally {
        this.isLoading = false;
      }
    },
  },
};
</script>

<template>
  <MainLayout
    :title="$t('KYC')"
    :description="$t('Contact information')"
  >
    <CsFormGroup class="&__content">
      <CsFormInput
        v-model="email"
        :label="$t('Email address')"
        :clear="true"
        inputmode="email"
        :error="errors.email"
        @update:modelValue="errors.email = undefined"
      />
      <CsFormInput
        v-model="phone"
        :label="$t('Phone number')"
        :clear="true"
        :error="errors.phone"
        inputmode="tel"
        @update:modelValue="errors.phone = undefined"
        @focusout="formatPhone"
      />
    </CsFormGroup>

    <CsButton
      type="primary"
      :isLoading="isLoading"
      @click="confirm"
    >
      {{ $t('Continue') }}
    </CsButton>
  </MainLayout>
</template>

<style lang="scss">
  .#{ $filename } {
    $self: &;

    &__content {
      flex-grow: 1;
    }
  }
</style>
