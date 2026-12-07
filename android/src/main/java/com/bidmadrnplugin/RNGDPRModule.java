package com.bidmadrnplugin;

import android.app.Activity;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.adop.sdk.userinfo.consent.GoogleGDPRConsent;
import com.adop.sdk.userinfo.consent.GoogleGDPRListener;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.google.android.ump.FormError;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public class RNGDPRModule extends ReactContextBaseJavaModule {
	private static final String EVENT_NAME = "BidmadGDPRCallback";

	/**
	 * One JS RNBidmadGDPR. Like a native app, the SDK consent object is created with the instance;
	 * if there is no Activity yet, it is created on first use, and debug settings made before that
	 * are applied then. Without an Activity a call does nothing, as on iOS.
	 */
	private static final class Entry {
		@Nullable GoogleGDPRConsent consent;
		@Nullable String debugDeviceId;
		boolean debugIsEEA;
		boolean debugSet;
	}

	private final Map<String, Entry> entries = new ConcurrentHashMap<>();

	public RNGDPRModule(ReactApplicationContext context) {
		super(context);
	}

	@NonNull
	@Override
	public String getName() {
		return "RNBidmadGDPRModule";
	}

	@ReactMethod
	public void createInstance(Promise promise) {
		String instanceId = UUID.randomUUID().toString();
		entries.put(instanceId, new Entry());
		obtain(instanceId);
		promise.resolve(instanceId);
	}

	@ReactMethod
	public void setDebug(String instanceId, String testDeviceId, boolean isEEA, Promise promise) {
		Entry entry = entries.get(instanceId);
		if (entry != null) {
			synchronized (entry) {
				entry.debugDeviceId = testDeviceId;
				entry.debugIsEEA = isEEA;
				entry.debugSet = true;
				if (entry.consent != null) {
					entry.consent.setDebug(testDeviceId, isEEA);
				}
			}
		}
		promise.resolve(null);
	}

	@ReactMethod
	public void requestConsentInfoUpdate(String instanceId, Promise promise) {
		GoogleGDPRConsent consent = obtain(instanceId);
		if (consent != null) {
			consent.requestConsentInfoUpdate();
		}
		promise.resolve(null);
	}

	@ReactMethod
	public void isConsentFormAvailable(String instanceId, Promise promise) {
		GoogleGDPRConsent consent = obtain(instanceId);
		promise.resolve(consent != null && consent.isConsentFormAvailable());
	}

	@ReactMethod
	public void loadForm(String instanceId, Promise promise) {
		GoogleGDPRConsent consent = obtain(instanceId);
		if (consent != null) {
			consent.loadForm();
		}
		promise.resolve(null);
	}

	@ReactMethod
	public void showForm(String instanceId, Promise promise) {
		GoogleGDPRConsent consent = obtain(instanceId);
		if (consent != null) {
			consent.showForm();
		}
		promise.resolve(null);
	}

	@ReactMethod
	public void getConsentStatus(String instanceId, Promise promise) {
		GoogleGDPRConsent consent = obtain(instanceId);
		promise.resolve(consent != null ? consent.getConsentStatus() : GoogleGDPRConsent.ConsentStatus.UNKNOWN);
	}

	@ReactMethod
	public void reset(String instanceId, Promise promise) {
		GoogleGDPRConsent consent = obtain(instanceId);
		if (consent != null) {
			consent.reset();
		}
		promise.resolve(null);
	}

	@ReactMethod
	public void disposeInstance(String instanceId, Promise promise) {
		Entry entry = entries.remove(instanceId);
		if (entry != null) {
			synchronized (entry) {
				if (entry.consent != null) {
					entry.consent.setListener(null);
					entry.consent = null;
				}
			}
		}
		promise.resolve(null);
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
		for (Entry entry : entries.values()) {
			synchronized (entry) {
				if (entry.consent != null) {
					entry.consent.setListener(null);
				}
			}
		}
		entries.clear();
	}

	/** The instance's consent object, created now if needed. Null for an unknown instance or without an Activity. */
	@Nullable
	private GoogleGDPRConsent obtain(String instanceId) {
		Entry entry = entries.get(instanceId);
		if (entry == null) {
			return null;
		}
		synchronized (entry) {
			if (entry.consent == null) {
				Activity activity = getReactApplicationContext().getCurrentActivity();
				if (activity == null) {
					return null;
				}
				GoogleGDPRConsent consent = new GoogleGDPRConsent(activity);
				consent.setListener(listener(instanceId));
				if (entry.debugSet) {
					consent.setDebug(entry.debugDeviceId, entry.debugIsEEA);
				}
				entry.consent = consent;
			}
			return entry.consent;
		}
	}

	private GoogleGDPRListener listener(String instanceId) {
		return new GoogleGDPRListener() {
			@Override
			public void onConsentInfoUpdateSuccess() {
				send(instanceId, "onConsentInfoUpdateSuccess", null, false);
			}

			@Override
			public void onConsentInfoUpdateFailure(FormError formError) {
				send(instanceId, "onConsentInfoUpdateFailure", formError, true);
			}

			@Override
			public void onConsentFormLoadSuccess() {
				send(instanceId, "onConsentFormLoadSuccess", null, false);
			}

			@Override
			public void onConsentFormLoadFailure(FormError formError) {
				send(instanceId, "onConsentFormLoadFailure", formError, true);
			}

			@Override
			public void onConsentFormDismissed(@Nullable FormError formError) {
				// No error means the form was dismissed after the user made a choice.
				send(instanceId, "onConsentFormDismissed", formError, formError != null);
			}
		};
	}

	private void send(String instanceId, String action, @Nullable FormError error, boolean failed) {
		WritableMap params = Arguments.createMap();
		params.putString("instanceId", instanceId);
		params.putString("action", action);
		if (failed) {
			BidmadBridgeEvent.addError(params, error);
		}
		getReactApplicationContext().emitDeviceEvent(EVENT_NAME, params);
	}
}
