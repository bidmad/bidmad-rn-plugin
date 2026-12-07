package com.bidmadrnplugin;

import android.content.Context;

import androidx.annotation.NonNull;

import ad.helper.openbidding.adview.BaseAdView;

/** A Bidmad banner view in standard (non full-width) mode. */
final class RNBanner extends BaseAdView {
    RNBanner(@NonNull Context context, String zoneId) {
        super(context, zoneId);
        setObject();
        mBanner.setFullBanner(false);
    }
}
