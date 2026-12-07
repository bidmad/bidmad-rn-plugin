package com.bidmadrnplugin;

import android.app.Activity;

import ad.helper.openbidding.interstitial.BaseInterstitial;

/** A Bidmad interstitial bound to the Activity it was created with. */
final class RNInterstitial extends BaseInterstitial {
	RNInterstitial(Activity activity, String zoneId) {
		super(zoneId);
		setActivity(activity);
		setObject();
	}

	Activity getActivity() {
		return mActivity;
	}
}
