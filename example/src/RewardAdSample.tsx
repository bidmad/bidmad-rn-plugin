import React, { useEffect, useRef, useState } from "react";
import { View, Text, Button } from "react-native";
import { RNBidmadReward } from "bidmad-rn-plugin";

function RewardAdSample() {
  const [receivedCallback, showCallback] = useState("NOTHING");
  // Shows the latest callback and logs every one, so the full sequence is in the console.
  const setReceivedCallback = (text: string) => {
    console.log(`[Reward] ${text}`);
    showCallback(text);
  };
  const rewardAd = useRef<RNBidmadReward | null>(null);

  useEffect(() => {
    let disposed = false;

    RNBidmadReward.create(
      "29e1ef67-98d2-47b3-9fa2-9192327dd75d",
      "7d9a2c9e-5755-4022-85f1-6d4fc79e4418"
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
          onComplete: (info) => setReceivedCallback(`COMPLETE ${info?.adNetworkName ?? ""}`),
          onSkip: (info) => setReceivedCallback(`SKIP ${info?.adNetworkName ?? ""}`),
          onClick: (info) => setReceivedCallback(`CLICK ${info?.adNetworkName ?? ""}`),
          onClose: (info) => setReceivedCallback(`CLOSE ${info?.adNetworkName ?? ""}`),
        });
        rewardAd.current = ad;
      })
      .catch((error) => setReceivedCallback(`CREATE FAIL ${error}`));

    // Release the ad and its listener when the screen goes away.
    return () => {
      disposed = true;
      rewardAd.current?.dispose();
      rewardAd.current = null;
    };
  }, []);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "black" }}>
        Received callbacks: {receivedCallback}
      </Text>
      <View style={{ paddingTop: 5, paddingBottom: 5 }}>
        <Button title="load" onPress={() => rewardAd.current?.load()} />
      </View>
      <View style={{ paddingTop: 5, paddingBottom: 5 }}>
        <Button title="show" onPress={() => rewardAd.current?.show()} />
      </View>
    </View>
  );
}

export default RewardAdSample;
