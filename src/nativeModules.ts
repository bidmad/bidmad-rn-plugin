import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

export const LINKING_ERROR =
  `The package 'bidmad-rn-plugin' doesn't seem to be linked. Make sure: \n\n` +
  Platform.select({
    ios: "- The iOS project uses React Native's Swift Package Manager mode and you have run 'npx react-native spm'\n",
    default: '',
  }) +
  '- You rebuilt the app after installing the package\n';

/** The native module, looked up on first use so that importing the package never throws. */
export function getNativeModule(name: string): any {
  const nativeModule = NativeModules[name];
  if (nativeModule == null) {
    throw new Error(LINKING_ERROR);
  }
  return nativeModule;
}

/**
 * Information about the ad a callback is for, as the native SDKs report it (the Flutter plugin's
 * BidmadInfo has the same fields).
 */
export type RNBidmadAdInfo = {
  /** The ad network that served the ad. */
  adNetworkName: string;
  /** The ad type, e.g. "banner", "interstitial" or "reward". */
  adType: string;
  zoneId: string;
  vpc: number;
  vpi: number;
  /** Banners only: the size requested from the network. */
  requestedBannerAdSize?: { width: number; height: number };
  /** Banners only: the size of the ad that was loaded. */
  loadedBannerAdSize?: { width: number; height: number };
};

/** The info dictionary the native modules send (same keys on iOS and Android). */
export type NativeAdInfo = { [key: string]: unknown };

/** The payload the native modules send with every ad and consent event. */
export type NativeEvent = {
  instanceId: string;
  action: string;
  error?: string;
  errorCode?: number;
  info?: NativeAdInfo;
};

function size(width: unknown, height: unknown) {
  return typeof width === 'number' && typeof height === 'number' ? { width, height } : undefined;
}

/** Converts the native info dictionary; undefined when the SDK sent none. */
export function parseAdInfo(info?: NativeAdInfo | null): RNBidmadAdInfo | undefined {
  if (info == null || typeof info.adNetworkName !== 'string') {
    return undefined;
  }
  return {
    adNetworkName: info.adNetworkName,
    adType: typeof info.adType === 'string' ? info.adType : '',
    zoneId: typeof info.zoneId === 'string' ? info.zoneId : '',
    vpc: typeof info.vpc === 'number' ? info.vpc : 0,
    vpi: typeof info.vpi === 'number' ? info.vpi : 0,
    requestedBannerAdSize: size(info.requestedBannerAdWidth, info.requestedBannerAdHeight),
    loadedBannerAdSize: size(info.loadedBannerAdWidth, info.loadedBannerAdHeight),
  };
}

type BidmadEventEmitter = NativeEventEmitter<{ [eventName: string]: [NativeEvent] }>;

const eventEmitters: { [name: string]: BidmadEventEmitter } = {};

/** One shared event emitter per native module, created on first use. */
export function getEventEmitter(name: string): BidmadEventEmitter {
  let eventEmitter = eventEmitters[name];
  if (eventEmitter === undefined) {
    eventEmitter = new NativeEventEmitter(getNativeModule(name)) as BidmadEventEmitter;
    eventEmitters[name] = eventEmitter;
  }
  return eventEmitter;
}
