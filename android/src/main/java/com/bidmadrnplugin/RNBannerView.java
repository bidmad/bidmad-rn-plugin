package com.bidmadrnplugin;

import android.app.Activity;
import android.content.Context;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.adop.sdk.BMAdError;
import com.adop.sdk.BMAdInfo;
import com.adop.sdk.adview.AdViewListener;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.LifecycleEventListener;
import com.facebook.react.bridge.ReactContext;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.UIManagerHelper;
import com.facebook.react.uimanager.events.Event;
import com.facebook.react.uimanager.events.EventDispatcher;

/**
 * Hosts a Bidmad banner. The banner is created once the view is attached and has a zone ID,
 * loads right away (the SDK refreshes it), and is removed when React Native drops the view.
 * Works on the New Architecture: no Fragment, events go through the view's EventDispatcher.
 */
public class RNBannerView extends FrameLayout implements LifecycleEventListener {
    static final String EVENT_LOAD = "topBidmadBannerLoad";
    static final String EVENT_LOAD_FAIL = "topBidmadBannerLoadFail";
    static final String EVENT_CLICK = "topBidmadBannerClick";

    private final ThemedReactContext reactContext;
    @Nullable private String zoneId;
    @Nullable private RNBanner banner;
    // Set when React Native drops the view; a dropped view never creates a banner again.
    private boolean dropped;

    // React Native lays out its own views only; natively added children are measured here.
    private final Runnable measureAndLayout = () -> {
        measure(
            MeasureSpec.makeMeasureSpec(getWidth(), MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(getHeight(), MeasureSpec.EXACTLY));
        layout(getLeft(), getTop(), getRight(), getBottom());
    };

    public RNBannerView(@NonNull ThemedReactContext context) {
        super(context);
        this.reactContext = context;
        // Pause and resume the banner with the Activity, as the native guide tells apps to do.
        context.addLifecycleEventListener(this);
    }

    @Override
    public void onHostResume() {
        if (banner != null) {
            banner.onResume();
        }
    }

    @Override
    public void onHostPause() {
        if (banner != null) {
            banner.onPause();
        }
    }

    @Override
    public void onHostDestroy() {
        drop();
    }

    void setZoneId(@Nullable String zoneId) {
        if (zoneId == null ? this.zoneId == null : zoneId.equals(this.zoneId)) {
            return;
        }
        this.zoneId = zoneId;
        destroy();
        createIfPossible();
    }

    /**
     * Called by RNBidmadBannerController.load(): passes the request to the SDK, the same as a native
     * app calling load(). The SDK ignores it while an ad is loaded; a loaded banner refreshes on the
     * zone's interval.
     */
    void load() {
        if (banner != null) {
            banner.load();
        } else {
            createIfPossible();
        }
    }

    /** Called when React Native drops the view. */
    void drop() {
        dropped = true;
        reactContext.removeLifecycleEventListener(this);
        destroy();
    }

    private void destroy() {
        if (banner != null) {
            banner.setListener(null);
            banner.remove();
            banner = null;
        }
        removeAllViews();
    }

    @Override
    protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        createIfPossible();
    }

    @Override
    public void requestLayout() {
        super.requestLayout();
        post(measureAndLayout);
    }

    private void createIfPossible() {
        if (dropped || banner != null || zoneId == null || zoneId.isEmpty() || !isAttachedToWindow()) {
            return;
        }

        Activity activity = reactContext.getCurrentActivity();
        Context context = activity != null ? activity : reactContext;
        banner = new RNBanner(context, zoneId);
        banner.setListener(listener);

        View bannerView = banner.getView();
        if (bannerView != null) {
            if (bannerView.getParent() instanceof ViewGroup) {
                ((ViewGroup) bannerView.getParent()).removeView(bannerView);
            }
            addView(bannerView, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
        }
        banner.load();
    }

    private final AdViewListener listener = new AdViewListener() {
        @Override
        public void onLoadAd(@NonNull BMAdInfo info) {
            dispatch(EVENT_LOAD, withInfo(info));
        }

        @Override
        public void onLoadFailAd(BMAdError bmAdError) {
            WritableMap data = Arguments.createMap();
            BidmadBridgeEvent.addError(data, bmAdError);
            dispatch(EVENT_LOAD_FAIL, data);
        }

        @Override
        public void onClickAd(@NonNull BMAdInfo info) {
            dispatch(EVENT_CLICK, withInfo(info));
        }
    };

    private static WritableMap withInfo(@Nullable BMAdInfo info) {
        WritableMap data = Arguments.createMap();
        WritableMap infoMap = BidmadBridgeEvent.info(info);
        if (infoMap != null) {
            data.putMap("info", infoMap);
        }
        return data;
    }

    private void dispatch(String eventName, WritableMap data) {
        ReactContext context = (ReactContext) getContext();
        EventDispatcher dispatcher = UIManagerHelper.getEventDispatcherForReactTag(context, getId());
        if (dispatcher != null) {
            dispatcher.dispatchEvent(new BannerEvent(UIManagerHelper.getSurfaceId(this), getId(), eventName, data));
        }
    }

    private static class BannerEvent extends Event<BannerEvent> {
        private final String eventName;
        private final WritableMap data;

        BannerEvent(int surfaceId, int viewTag, String eventName, WritableMap data) {
            super(surfaceId, viewTag);
            this.eventName = eventName;
            this.data = data;
        }

        @NonNull
        @Override
        public String getEventName() {
            return eventName;
        }

        @Nullable
        @Override
        protected WritableMap getEventData() {
            return data;
        }
    }
}
