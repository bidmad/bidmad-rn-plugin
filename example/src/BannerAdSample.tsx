import React, { useRef, useState } from "react";
import { View, Text, Button } from "react-native";
import { RNBidmadBanner, RNBidmadBannerController, RNBidmadBannerSize } from "bidmad-rn-plugin";

function BannerAdSample() {
  const [receivedCallback, showCallback] = useState("NOTHING");
  // Shows the latest callback and logs every one, so the full sequence is in the console.
  const setReceivedCallback = (text: string) => {
    console.log(`[Banner] ${text}`);
    showCallback(text);
  };
  const bannerController = useRef<RNBidmadBannerController | null>(null);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "black" }}>
        Received callbacks: {receivedCallback}
      </Text>
      <View
        style={{
          width: 320,
          height: 50,
          backgroundColor: "lightblue",
        }}
      >
        <RNBidmadBanner
          iOSZoneId="1c3e3085-333f-45af-8427-2810c26a72fc"
          androidZoneId="944fe870-fa3a-4d1b-9cc2-38e50b2aed43"
          bannerSize={RNBidmadBannerSize.BANNER}
          onLoad={(info) => {
            setReceivedCallback(`LOAD ${info?.adNetworkName ?? ""}`);
          }}
          onLoadFail={(error: string, code?: number) => {
            setReceivedCallback(`FAIL ${code ?? ""} ${error}`);
          }}
          onClick={(info) => {
            setReceivedCallback(`CLICK ${info?.adNetworkName ?? ""}`);
          }}
          onControllerCreated={(controller) => {
            bannerController.current = controller;
          }}
        />
      </View>
      <View style={{ paddingTop: 5 }}>
        <Button title="load" onPress={() => bannerController.current?.load()} />
      </View>
    </View>
  );
}

export default BannerAdSample;
