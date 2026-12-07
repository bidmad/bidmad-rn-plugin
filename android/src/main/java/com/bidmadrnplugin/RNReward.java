package com.bidmadrnplugin;

import android.app.Activity;

import ad.helper.openbidding.reward.BaseReward;

/** A Bidmad rewarded ad bound to the Activity it was created with. */
final class RNReward extends BaseReward {
	RNReward(Activity activity, String zoneId) {
		super(zoneId);
		setActivity(activity);
		setObject();
	}

	Activity getActivity() {
		return mActivity;
	}
}
