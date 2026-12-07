import { Platform } from 'react-native';
import type { EmitterSubscription } from 'react-native';
import { getEventEmitter, getNativeModule } from './nativeModules';
import type { NativeEvent } from './nativeModules';

const MODULE_NAME = 'RNBidmadGDPRModule';
const EVENT_NAME = 'BidmadGDPRCallback';

export enum RNBidmadUMPStatus {
  Unknown = 0,
  Required = 1,
  NotRequired = 2,
  Obtained = 3,
}

export interface RNBidmadGDPRCallbacks {
  onConsentInfoUpdateSuccess?: () => void;
  onConsentInfoUpdateFailure?: (formError: string, errorCode?: number) => void;
  onConsentFormLoadSuccess?: () => void;
  onConsentFormLoadFailure?: (formError: string, errorCode?: number) => void;
  /** formError is null when the form closed after the user made a choice. */
  onConsentFormDismissed?: (formError: string | null, errorCode?: number) => void;
}

class RNBidmadGDPR {
  readonly instanceId: string;
  private callbacks?: RNBidmadGDPRCallbacks;
  private subscription: EmitterSubscription | null;

  constructor(instanceId: string) {
    this.instanceId = instanceId;
    this.subscription = getEventEmitter(MODULE_NAME).addListener(
      EVENT_NAME,
      (event: NativeEvent) => {
        if (event.instanceId !== this.instanceId) {
          return;
        }
        switch (event.action) {
          case 'onConsentInfoUpdateSuccess':
            this.callbacks?.onConsentInfoUpdateSuccess?.();
            break;
          case 'onConsentInfoUpdateFailure':
            this.callbacks?.onConsentInfoUpdateFailure?.(event.error ?? 'Unknown error', event.errorCode);
            break;
          case 'onConsentFormLoadSuccess':
            this.callbacks?.onConsentFormLoadSuccess?.();
            break;
          case 'onConsentFormLoadFailure':
            this.callbacks?.onConsentFormLoadFailure?.(event.error ?? 'Unknown error', event.errorCode);
            break;
          case 'onConsentFormDismissed':
            this.callbacks?.onConsentFormDismissed?.(event.error ?? null, event.errorCode);
            break;
        }
      }
    );
  }

  /** Creates a consent instance; null on platforms other than iOS and Android. */
  static async create(): Promise<RNBidmadGDPR | null> {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') {
      return null;
    }
    const instanceId: string = await getNativeModule(MODULE_NAME).createInstance();
    return new RNBidmadGDPR(instanceId);
  }

  setCallbacks(callbacks: RNBidmadGDPRCallbacks) {
    this.callbacks = callbacks;
  }

  async setDebug(testDeviceId: string, isEEA: boolean): Promise<void> {
    await getNativeModule(MODULE_NAME).setDebug(this.instanceId, testDeviceId, isEEA);
  }

  async requestConsentInfoUpdate(): Promise<void> {
    await getNativeModule(MODULE_NAME).requestConsentInfoUpdate(this.instanceId);
  }

  async isConsentFormAvailable(): Promise<boolean> {
    return Boolean(await getNativeModule(MODULE_NAME).isConsentFormAvailable(this.instanceId));
  }

  async loadForm(): Promise<void> {
    await getNativeModule(MODULE_NAME).loadForm(this.instanceId);
  }

  async getConsentStatus(): Promise<RNBidmadUMPStatus> {
    const status: number | null = await getNativeModule(MODULE_NAME).getConsentStatus(this.instanceId);
    return status ?? RNBidmadUMPStatus.Unknown;
  }

  async reset(): Promise<void> {
    await getNativeModule(MODULE_NAME).reset(this.instanceId);
  }

  async showForm(): Promise<void> {
    await getNativeModule(MODULE_NAME).showForm(this.instanceId);
  }

  /** Releases the consent instance and its event listener. The instance cannot be used afterwards. */
  dispose() {
    this.subscription?.remove();
    this.subscription = null;
    this.callbacks = undefined;
    getNativeModule(MODULE_NAME).disposeInstance(this.instanceId);
  }
}

export default RNBidmadGDPR;
