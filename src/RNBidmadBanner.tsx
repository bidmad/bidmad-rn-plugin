import React, { useEffect, useRef } from "react";
import {
  requireNativeComponent,
  UIManager,
  Platform,
  View,
  findNodeHandle,
} from "react-native";
import type { NativeSyntheticEvent, ViewStyle } from "react-native";
import { LINKING_ERROR, parseAdInfo } from "./nativeModules";
import type { NativeAdInfo, RNBidmadAdInfo } from "./nativeModules";

export const RNBidmadBannerSize = {
  BANNER: "320x50",
  LARGE_BANNER: "320x100",
  MREC: "300x250",
} as const;

export type RNBidmadBannerSizeValue =
  (typeof RNBidmadBannerSize)[keyof typeof RNBidmadBannerSize];

const ComponentName = "RNBidmadBannerComponent";

type NativeBannerProps = {
  style: ViewStyle;
  zoneId?: string;
  onLoad: (event: NativeSyntheticEvent<{ info?: NativeAdInfo }>) => void;
  onLoadFail: (event: NativeSyntheticEvent<{ error?: string; errorCode?: number }>) => void;
  onClickHandler: (event: NativeSyntheticEvent<{ info?: NativeAdInfo }>) => void;
};

// Resolved on first render, so importing the package never throws when the native side is missing.
let NativeBanner: ReturnType<typeof requireNativeComponent<NativeBannerProps>> | null = null;
function getNativeBanner() {
  if (NativeBanner === null) {
    if (!UIManager.hasViewManagerConfig(ComponentName)) {
      throw new Error(LINKING_ERROR);
    }
    NativeBanner = requireNativeComponent<NativeBannerProps>(ComponentName);
  }
  return NativeBanner;
}

type RNBidmadPluginRef = React.RefObject<React.ComponentRef<typeof View> | null>;

export class RNBidmadBannerController {
  private bidmadRef: RNBidmadPluginRef;

  constructor(bidmadRef: RNBidmadPluginRef) {
    this.bidmadRef = bidmadRef;
  }

  /**
   * Asks the SDK to load an ad, as the native load() does. The banner loads by itself when it
   * appears, and a loaded banner refreshes on the zone's interval; while an ad is loaded the SDK
   * ignores this call, so use it to retry after onLoadFail.
   */
  public load(): void {
    const handle = findNodeHandle(this.bidmadRef.current);
    const commands = (UIManager.getViewManagerConfig(ComponentName) as
      | { Commands?: { [name: string]: number } }
      | null)?.Commands;
    if (handle != null && commands?.load != null) {
      UIManager.dispatchViewManagerCommand(handle, commands.load, []);
    }
  }
}

export type RNBidmadBannerProps = {
  iOSZoneId?: string;
  androidZoneId?: string;
  bannerSize?: RNBidmadBannerSizeValue;
  /** Receives the banner's controller; controller.load() retries loading, e.g. after onLoadFail. */
  onControllerCreated?: (controller: RNBidmadBannerController) => void;
  onLoad?: (info?: RNBidmadAdInfo) => void;
  onLoadFail?: (error: string, errorCode?: number) => void;
  onClick?: (info?: RNBidmadAdInfo) => void;
};

function bannerDimensions(size?: RNBidmadBannerSizeValue) {
  switch (size) {
    case RNBidmadBannerSize.MREC:
      return { width: 300, height: 250 };
    case RNBidmadBannerSize.LARGE_BANNER:
      return { width: 320, height: 100 };
    default:
      // BANNER, and the default when no size is given
      return { width: 320, height: 50 };
  }
}

export const RNBidmadBanner = (props: RNBidmadBannerProps) => {
  const bidmadRef = useRef<React.ComponentRef<typeof View>>(null);
  // One controller for the banner's lifetime, so an inline onControllerCreated never loops.
  const controllerRef = useRef<RNBidmadBannerController | null>(null);
  if (controllerRef.current === null) {
    controllerRef.current = new RNBidmadBannerController(bidmadRef);
  }

  const { onControllerCreated } = props;
  useEffect(() => {
    onControllerCreated?.(controllerRef.current!);
  }, [onControllerCreated]);

  if (Platform.OS !== "ios" && Platform.OS !== "android") {
    return <View />;
  }

  const Banner = getNativeBanner();
  const zoneId = Platform.OS === "ios" ? props.iOSZoneId : props.androidZoneId;
  const { width, height } = bannerDimensions(props.bannerSize);

  return (
    <View>
      <Banner
        ref={bidmadRef as any}
        style={{ width, height, alignSelf: "center" }}
        zoneId={zoneId}
        onLoad={(event) => props.onLoad?.(parseAdInfo(event.nativeEvent.info))}
        onLoadFail={(event) =>
          props.onLoadFail?.(event.nativeEvent.error ?? "No Message", event.nativeEvent.errorCode)
        }
        onClickHandler={(event) => props.onClick?.(parseAdInfo(event.nativeEvent.info))}
      />
    </View>
  );
};

export default RNBidmadBanner;
