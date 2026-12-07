import { Platform } from 'react-native';
import type { EmitterSubscription } from 'react-native';
import { getEventEmitter, getNativeModule, parseAdInfo } from './nativeModules';
import type { NativeEvent, RNBidmadAdInfo } from './nativeModules';

const MODULE_NAME = 'RNBidmadRewardModule';
const EVENT_NAME = 'BidmadRewardCallback';

/**
 * The SDK's callbacks, passed through unchanged. As in the native SDKs, the next ad is loaded
 * automatically after a show, and its result arrives as onLoad / onLoadFail as well.
 */
export interface RNBidmadRewardCallbacks {
  onLoad?: (info?: RNBidmadAdInfo) => void;
  onLoadFail?: (error: string, errorCode?: number) => void;
  onShow?: (info?: RNBidmadAdInfo) => void;
  /** The SDK could not present the loaded ad. */
  onShowFail?: (error: string, errorCode?: number, info?: RNBidmadAdInfo) => void;
  /** The user earned the reward. */
  onComplete?: (info?: RNBidmadAdInfo) => void;
  onSkip?: (info?: RNBidmadAdInfo) => void;
  onClick?: (info?: RNBidmadAdInfo) => void;
  onClose?: (info?: RNBidmadAdInfo) => void;
}

class RNBidmadReward {
  readonly instanceId: string;
  private callbacks?: RNBidmadRewardCallbacks;
  private subscription: EmitterSubscription | null;

  constructor(instanceId: string) {
    this.instanceId = instanceId;
    this.subscription = getEventEmitter(MODULE_NAME).addListener(
      EVENT_NAME,
      (event: NativeEvent) => {
        if (event.instanceId !== this.instanceId) {
          return;
        }
        const info = parseAdInfo(event.info);
        const error = event.error ?? 'Unknown error';
        switch (event.action) {
          case 'onRewardLoad':
            this.callbacks?.onLoad?.(info);
            break;
          case 'onRewardLoadFail':
            this.callbacks?.onLoadFail?.(error, event.errorCode);
            break;
          case 'onRewardShow':
            this.callbacks?.onShow?.(info);
            break;
          case 'onRewardShowFail':
            this.callbacks?.onShowFail?.(error, event.errorCode, info);
            break;
          case 'onRewardComplete':
            this.callbacks?.onComplete?.(info);
            break;
          case 'onRewardSkip':
            this.callbacks?.onSkip?.(info);
            break;
          case 'onRewardClick':
            this.callbacks?.onClick?.(info);
            break;
          case 'onRewardClose':
            this.callbacks?.onClose?.(info);
            break;
        }
      }
    );
  }

  /** Creates a rewarded ad for this platform's zone ID; null on other platforms. */
  static async create(
    iOSZoneId: string,
    androidZoneId: string
  ): Promise<RNBidmadReward | null> {
    const zoneId = Platform.select({ ios: iOSZoneId, android: androidZoneId });
    if (zoneId === undefined) {
      return null;
    }
    const instanceId: string = await getNativeModule(MODULE_NAME).createInstance(zoneId);
    return new RNBidmadReward(instanceId);
  }

  /** Requests an ad, as the native load() does. The result arrives as onLoad or onLoadFail. */
  async load(): Promise<void> {
    await getNativeModule(MODULE_NAME).load(this.instanceId);
  }

  /** Shows the loaded ad. As natively, without a loaded ad the SDK starts loading one instead. */
  async show(): Promise<void> {
    await getNativeModule(MODULE_NAME).show(this.instanceId);
  }

  async isLoaded(): Promise<boolean> {
    return Boolean(await getNativeModule(MODULE_NAME).isLoaded(this.instanceId));
  }

  setCallbacks(callbacks: RNBidmadRewardCallbacks) {
    this.callbacks = callbacks;
  }

  /** Releases the ad and its event listener. The instance cannot be used afterwards. */
  dispose() {
    this.subscription?.remove();
    this.subscription = null;
    this.callbacks = undefined;
    getNativeModule(MODULE_NAME).disposeInstance(this.instanceId);
  }
}

export default RNBidmadReward;
