package com.bidmadrnplugin;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.ReadableArray;
import com.facebook.react.common.MapBuilder;
import com.facebook.react.uimanager.SimpleViewManager;
import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.annotations.ReactProp;

import java.util.Map;

public class RNBannerViewManager extends SimpleViewManager<RNBannerView> {
    public static final String CLASS_NAME = "RNBidmadBannerComponent";
    private static final int COMMAND_LOAD = 1;

    @NonNull
    @Override
    public String getName() {
        return CLASS_NAME;
    }

    @NonNull
    @Override
    protected RNBannerView createViewInstance(@NonNull ThemedReactContext reactContext) {
        return new RNBannerView(reactContext);
    }

    @ReactProp(name = "zoneId")
    public void setZoneId(RNBannerView view, @Nullable String zoneId) {
        view.setZoneId(zoneId);
    }

    @Nullable
    @Override
    public Map<String, Object> getExportedCustomDirectEventTypeConstants() {
        // Same JS prop names as the iOS banner (onLoad, onLoadFail, onClickHandler).
        return MapBuilder.<String, Object>of(
            RNBannerView.EVENT_LOAD, MapBuilder.of("registrationName", "onLoad"),
            RNBannerView.EVENT_LOAD_FAIL, MapBuilder.of("registrationName", "onLoadFail"),
            RNBannerView.EVENT_CLICK, MapBuilder.of("registrationName", "onClickHandler"));
    }

    @Nullable
    @Override
    public Map<String, Integer> getCommandsMap() {
        return MapBuilder.of("load", COMMAND_LOAD);
    }

    @Override
    public void receiveCommand(@NonNull RNBannerView view, String commandId, @Nullable ReadableArray args) {
        // The New Architecture passes the command name; the bridge passed the numeric id as a string.
        if ("load".equals(commandId) || String.valueOf(COMMAND_LOAD).equals(commandId)) {
            view.load();
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void receiveCommand(@NonNull RNBannerView view, int commandId, @Nullable ReadableArray args) {
        if (commandId == COMMAND_LOAD) {
            view.load();
        }
    }

    @Override
    public void onDropViewInstance(@NonNull RNBannerView view) {
        view.drop();
        super.onDropViewInstance(view);
    }
}
