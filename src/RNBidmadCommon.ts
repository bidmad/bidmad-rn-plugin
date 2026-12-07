import { Platform } from 'react-native';
import { getNativeModule } from './nativeModules';

export enum RNBidmadTrackingAuthorizationStatus {
  NotDetermined = 0,
  Restricted,
  Denied,
  Authorized,
  /** Kept for compatibility; never returned now that iOS 15.0 is the minimum. */
  LessThaniOS14,
}

const MODULE_NAME = 'RNBidmadCommonModule';

class RNBidmadCommon {
  /** Shows the App Tracking Transparency prompt on iOS. Android has no such prompt and returns NotDetermined. */
  static async reqAdTrackingAuthorization(): Promise<RNBidmadTrackingAuthorizationStatus> {
    let permission = RNBidmadTrackingAuthorizationStatus.NotDetermined;

    if (Platform.OS === 'ios') {
      permission =
        (await getNativeModule(MODULE_NAME).reqAdTrackingAuthorization()) as RNBidmadTrackingAuthorizationStatus;
    }

    return permission;
  }

  static async initializeSdk(
    iOSAppDomain: string,
    androidAppDomain: string
  ): Promise<boolean> {
    let initStatus = false;

    if (Platform.OS === 'ios') {
      initStatus = await getNativeModule(MODULE_NAME).initializeSdk(iOSAppDomain);
    } else if (Platform.OS === 'android') {
      initStatus = await getNativeModule(MODULE_NAME).initializeSdk(androidAppDomain);
    }

    return initStatus;
  }

  static async setChildDirectedAds(isChildDirectedAds: boolean): Promise<void> {
    if (Platform.OS === 'ios') {
      await getNativeModule(MODULE_NAME).setIsChildDirectedAds(isChildDirectedAds);
    } else if (Platform.OS === 'android') {
      await getNativeModule(MODULE_NAME).setChildDirectedAds(isChildDirectedAds);
    }
  }

  static async isChildDirectedTreatment(): Promise<boolean | null> {
    let isChild = null;

    if (['ios', 'android'].includes(Platform.OS)) {
      isChild = await getNativeModule(MODULE_NAME).isChildDirectedTreatment();
    }

    return isChild;
  }

  static async setDebug(isDebug: boolean): Promise<void> {
    if (Platform.OS === 'ios') {
      await getNativeModule(MODULE_NAME).setIsDebug(isDebug);
    } else if (Platform.OS === 'android') {
      await getNativeModule(MODULE_NAME).setDebug(isDebug);
    }
  }

  static async isDebug(): Promise<boolean> {
    let isDebug = false;

    if (['ios', 'android'].includes(Platform.OS)) {
      isDebug = await getNativeModule(MODULE_NAME).isDebug();
    }

    return isDebug;
  }

  static async setTestDeviceId(testDeviceId: string): Promise<void> {
    if (['ios', 'android'].includes(Platform.OS)) {
      await getNativeModule(MODULE_NAME).setTestDeviceId(testDeviceId);
    }
  }

  static async getTestDeviceId(): Promise<string | null> {
    let id = null;

    if (Platform.OS === 'ios') {
      id = await getNativeModule(MODULE_NAME).testDeviceId();
    } else if (Platform.OS === 'android') {
      id = await getNativeModule(MODULE_NAME).getTestDeviceId();
    }

    return id;
  }
  static async setCuid(cuid: string): Promise<void> {
    if (['ios', 'android'].includes(Platform.OS)) {
      await getNativeModule(MODULE_NAME).setCuid(cuid);
    }
  }

  static async getCuid(): Promise<string | null> {
    let cuid = null;

    if (Platform.OS === 'ios') {
      cuid = await getNativeModule(MODULE_NAME).cuid();
    } else if (Platform.OS === 'android') {
      cuid = await getNativeModule(MODULE_NAME).getCuid();
    }

    return cuid;
  }

  static async setUseServerSideCallback(
    useServerSideCallback: boolean
  ): Promise<void> {
    if (['ios', 'android'].includes(Platform.OS)) {
      await getNativeModule(MODULE_NAME).setUseServerSideCallback(
        useServerSideCallback
      );
    }
  }

  static async getUseServerSideCallback(): Promise<boolean> {
    let useSSC = false;

    if (Platform.OS === 'ios') {
      useSSC = await getNativeModule(MODULE_NAME).useServerSideCallback();
    } else if (Platform.OS === 'android') {
      useSSC = await getNativeModule(MODULE_NAME).getUseServerSideCallback();
    }

    return useSSC;
  }
}

export default RNBidmadCommon;
