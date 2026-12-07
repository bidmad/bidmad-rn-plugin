package com.bidmadrnplugin;

import android.app.Activity;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.adop.sdk.BMAdError;
import com.adop.sdk.BMAdInfo;
import com.adop.sdk.reward.RewardListener;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.UiThreadUtil;
import com.facebook.react.bridge.WritableMap;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

public class RNRewardModule extends ReactContextBaseJavaModule {
	private static final String EVENT_NAME = "BidmadRewardCallback";

	/**
	 * One JS RNBidmadReward. Like a native app, the SDK ad is created with the instance when an
	 * Activity is available; otherwise on first load()/show(). The SDK's callbacks, including those
	 * of its automatic reload after a show, are passed through unchanged.
	 */
	private static final class Entry {
		final String zoneId;
		@Nullable RNReward ad;

		Entry(String zoneId) {
			this.zoneId = zoneId;
		}
	}

	// Touched on the UI thread only.
	private final Map<String, Entry> entries = new HashMap<>();

	public RNRewardModule(ReactApplicationContext context) {
		super(context);
	}

	@NonNull
	@Override
	public String getName() {
		return "RNBidmadRewardModule";
	}

	@ReactMethod
	public void createInstance(String zoneId, Promise promise) {
		String instanceId = UUID.randomUUID().toString();
		onUiThread(() -> {
			Entry entry = new Entry(zoneId);
			entries.put(instanceId, entry);
			obtainAd(instanceId, entry);
			promise.resolve(instanceId);
		});
	}

	@ReactMethod
	public void load(String instanceId, Promise promise) {
		onUiThread(() -> {
			Entry entry = entries.get(instanceId);
			if (entry != null) {
				RNReward ad = obtainAd(instanceId, entry);
				if (ad != null) {
					ad.load();
				} else {
					send(instanceId, "onRewardLoadFail", null, null, "No current Activity to load the ad with.");
				}
			}
			promise.resolve(null);
		});
	}

	/** As natively: shows a loaded ad; without one, the SDK starts loading instead. */
	@ReactMethod
	public void show(String instanceId, Promise promise) {
		onUiThread(() -> {
			Entry entry = entries.get(instanceId);
			if (entry != null) {
				RNReward ad = obtainAd(instanceId, entry);
				if (ad != null) {
					ad.show();
				} else {
					send(instanceId, "onRewardShowFail", null, null, "No current Activity to show the ad on.");
				}
			}
			promise.resolve(null);
		});
	}

	@ReactMethod
	public void isLoaded(String instanceId, Promise promise) {
		onUiThread(() -> {
			Entry entry = entries.get(instanceId);
			promise.resolve(entry != null && entry.ad != null && entry.ad.isLoaded());
		});
	}

	@ReactMethod
	public void disposeInstance(String instanceId, Promise promise) {
		onUiThread(() -> {
			Entry entry = entries.remove(instanceId);
			if (entry != null && entry.ad != null) {
				entry.ad.setListener(null);
			}
			promise.resolve(null);
		});
	}

	@ReactMethod
	public void addListener(String eventName) {
		// Required by NativeEventEmitter; events are sent through the device event emitter.
	}

	@ReactMethod
	public void removeListeners(Integer count) {
		// Required by NativeEventEmitter.
	}

	@Override
	public void invalidate() {
		super.invalidate();
		onUiThread(() -> {
			for (Entry entry : entries.values()) {
				if (entry.ad != null) {
					entry.ad.setListener(null);
				}
			}
			entries.clear();
		});
	}

	/**
	 * The instance's SDK ad, created now with the current Activity if needed. An ad that is not
	 * loaded is recreated when the Activity has changed, so it never shows on a destroyed one.
	 */
	@Nullable
	private RNReward obtainAd(String instanceId, Entry entry) {
		Activity activity = getReactApplicationContext().getCurrentActivity();
		if (activity == null) {
			return entry.ad;
		}
		if (entry.ad == null || (entry.ad.getActivity() != activity && !entry.ad.isLoaded())) {
			if (entry.ad != null) {
				entry.ad.setListener(null);
			}
			RNReward ad = new RNReward(activity, entry.zoneId);
			ad.setListener(listener(instanceId));
			entry.ad = ad;
		}
		return entry.ad;
	}

	private RewardListener listener(String instanceId) {
		return new RewardListener() {
			@Override
			public void onLoadAd(BMAdInfo info) {
				send(instanceId, "onRewardLoad", info, null, null);
			}

			@Override
			public void onLoadFailAd(BMAdError error) {
				send(instanceId, "onRewardLoadFail", null, error, null);
			}

			@Override
			public void onShowAd(BMAdInfo info) {
				send(instanceId, "onRewardShow", info, null, null);
			}

			@Override
			public void onShowFailAd(BMAdError error, BMAdInfo info) {
				send(instanceId, "onRewardShowFail", info, error, null);
			}

			@Override
			public void onCompleteAd(BMAdInfo info) {
				send(instanceId, "onRewardComplete", info, null, null);
			}

			@Override
			public void onSkipAd(BMAdInfo info) {
				send(instanceId, "onRewardSkip", info, null, null);
			}

			@Override
			public void onClickAd(BMAdInfo info) {
				send(instanceId, "onRewardClick", info, null, null);
			}

			@Override
			public void onCloseAd(BMAdInfo info) {
				send(instanceId, "onRewardClose", info, null, null);
			}
		};
	}

	private static void onUiThread(Runnable runnable) {
		if (UiThreadUtil.isOnUiThread()) {
			runnable.run();
		} else {
			UiThreadUtil.runOnUiThread(runnable);
		}
	}

	private void send(String instanceId, String action, @Nullable BMAdInfo info, @Nullable BMAdError error, @Nullable String message) {
		WritableMap params = Arguments.createMap();
		params.putString("instanceId", instanceId);
		params.putString("action", action);
		WritableMap infoMap = BidmadBridgeEvent.info(info);
		if (infoMap != null) {
			params.putMap("info", infoMap);
		}
		if (error != null) {
			BidmadBridgeEvent.addError(params, error);
		} else if (message != null) {
			params.putString("error", message);
		}
		getReactApplicationContext().emitDeviceEvent(EVENT_NAME, params);
	}
}
