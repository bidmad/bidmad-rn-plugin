import React, { useEffect, useRef, useState } from "react";
import { View, Text, Button } from "react-native";
import { RNBidmadInterstitial } from "bidmad-rn-plugin";

function InterstitialAdSample() {
  const [receivedCallback, showCallback] = useState<string>("NOTHING");
  // Shows the latest callback and logs every one, so the full sequence is in the console.
  const setReceivedCallback = (text: string) => {
    console.log(`[Interstitial] ${text}`);
    showCallback(text);
  };
  const interstitialAd = useRef<RNBidmadInterstitial | null>(null);

  useEffect(() => {
    let disposed = false;

    RNBidmadInterstitial.create(
      "228b95a9-6f42-46d8-a40d-60f17f751eb1",
      "e9acd7fc-a962-40e4-aaad-9feab1b4f821"
    )
      .then((ad) => {
        if (disposed) {
          ad?.dispose();
          return;
        }
        ad?.setCallbacks({
          onLoad: (info) => setReceivedCallback(`LOAD ${info?.adNetworkName ?? ""}`),
          onLoadFail: (error: string, code?: number) => setReceivedCallback(`LOAD FAIL ${code ?? ""} ${error}`),
          onShow: (info) => setReceivedCallback(`SHOW ${info?.adNetworkName ?? ""}`),
          onShowFail: (error: string, code?: number) => setReceivedCallback(`SHOW FAIL ${code ?? ""} ${error}`),
          onClick: (info) => setReceivedCallback(`CLICK ${info?.adNetworkName ?? ""}`),
          onClose: (info) => setReceivedCallback(`CLOSE ${info?.adNetworkName ?? ""}`),
        });
        interstitialAd.current = ad;
      })
      .catch((error) => setReceivedCallback(`CREATE FAIL ${error}`));

    // Release the ad and its listener when the screen goes away.
    return () => {
      disposed = true;
      interstitialAd.current?.dispose();
      interstitialAd.current = null;
    };
  }, []);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "black" }}>
        Received callbacks: {receivedCallback}
      </Text>
      <View style={{ paddingTop: 5, paddingBottom: 5 }}>
        <Button title="load" onPress={() => interstitialAd.current?.load()} />
      </View>
      <View style={{ paddingTop: 5, paddingBottom: 5 }}>
        <Button title="show" onPress={() => interstitialAd.current?.show()} />
      </View>
    </View>
  );
}

export default InterstitialAdSample;
