package com.bidmadrnplugin;

import android.util.Size;

import androidx.annotation.Nullable;

import com.adop.sdk.BMAdError;
import com.adop.sdk.BMAdInfo;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.WritableMap;
import com.google.android.ump.FormError;

/** Builds the payloads the bridge modules send to JS, in the same shape on iOS and Android. */
final class BidmadBridgeEvent {
	private BidmadBridgeEvent() {}

	/**
	 * The SDK's ad info, with the keys the Flutter plugin uses as well: adNetworkName, adType,
	 * zoneId, vpc, vpi and, for banners, requestedBannerAdWidth/Height and loadedBannerAdWidth/Height.
	 */
	@Nullable
	static WritableMap info(@Nullable BMAdInfo info) {
		if (info == null) {
			return null;
		}
		WritableMap map = Arguments.createMap();
		map.putString("adNetworkName", info.getAdNetworkName());
		map.putString("adType", info.getAdType());
		map.putString("zoneId", info.getZoneId());
		map.putDouble("vpc", info.getVPC());
		map.putDouble("vpi", info.getVPI());
		Size requested = info.getBannerAdSize();
		if (requested != null) {
			map.putDouble("requestedBannerAdWidth", requested.getWidth());
			map.putDouble("requestedBannerAdHeight", requested.getHeight());
		}
		Size loaded = info.getRealBannerAdSize();
		if (loaded != null) {
			map.putDouble("loadedBannerAdWidth", loaded.getWidth());
			map.putDouble("loadedBannerAdHeight", loaded.getHeight());
		}
		return map;
	}

	/** Adds the SDK's error message and code to an event body. */
	static void addError(WritableMap body, @Nullable BMAdError error) {
		if (error == null) {
			body.putString("error", "Unknown error");
			return;
		}
		body.putString("error", error.getMsg() != null ? error.getMsg() : "Unknown error");
		body.putInt("errorCode", error.getErrorcode());
	}

	/** Adds a User Messaging Platform error's message and code to an event body. */
	static void addError(WritableMap body, @Nullable FormError error) {
		if (error == null) {
			body.putString("error", "Unknown error");
			return;
		}
		body.putString("error", error.getMessage() != null ? error.getMessage() : "Unknown error");
		body.putInt("errorCode", error.getErrorCode());
	}
}
