import React, { useEffect, useState } from "react";
import { View, Button, StyleSheet } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import RewardAdSample from "./RewardAdSample";
import InterstitialAdSample from "./InterstitialAdSample";
import BannerAdSample from "./BannerAdSample";
import GDPRSample from "./GDPRSample";

import {
  RNBidmadCommon,
  RNBidmadTrackingAuthorizationStatus,
} from "bidmad-rn-plugin";

type Screen = "Home" | "BannerAdSample" | "InterstitialAdSample" | "RewardAdSample" | "GDPRSample";

export default function App() {
  const [screen, setScreen] = useState<Screen>("Home");

  useEffect(() => {
    const initialAction = async () => {
      // Enable debug logs before initializing, so the initialization is logged too.
      await RNBidmadCommon.setDebug(true);

      // Before requesting ads, please initialize BidmadSDK first.
      // The public Bidmad sample domain (iOS and Android); use your own app domains.
      const isInitialized = await RNBidmadCommon.initializeSdk(
        "common-serving-bidmad.adop.co.kr",
        "common-serving-bidmad.adop.co.kr"
      );
      console.log(`BidmadSDK initialized: ${isInitialized}`);

      // Please set NSUserTrackingUsageDescription in info.plist before calling reqAdTrackingAuthorization method
      const appTrackingStatus =
        await RNBidmadCommon.reqAdTrackingAuthorization();

      switch (appTrackingStatus) {
        case RNBidmadTrackingAuthorizationStatus.NotDetermined:
          console.log(`AppTrackingTransparency: NOT DETERMINED`);
          break;
        case RNBidmadTrackingAuthorizationStatus.Restricted:
          console.log(`AppTrackingTransparency: RESTRICTED`);
          break;
        case RNBidmadTrackingAuthorizationStatus.Denied:
          console.log(`AppTrackingTransparency: DENIED`);
          break;
        case RNBidmadTrackingAuthorizationStatus.Authorized:
          console.log(`AppTrackingTransparency: AUTHORIZED`);
          break;
      }
    };

    // initializeSdk method must first be called before any ad loading
    initialAction().catch((error) => console.error("BidmadSDK setup failed", error));
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        {screen === "Home" ? (
          <HomeScreen onNavigate={setScreen} />
        ) : (
          <View style={styles.container}>
            <Button title="< Back" onPress={() => setScreen("Home")} />
            {screen === "BannerAdSample" && <BannerAdSample />}
            {screen === "InterstitialAdSample" && <InterstitialAdSample />}
            {screen === "RewardAdSample" && <RewardAdSample />}
            {screen === "GDPRSample" && <GDPRSample />}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function HomeScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  return (
    <View style={styles.home}>
      <View style={styles.button}>
        <Button
          title="Banner Ad Sample"
          onPress={() => onNavigate("BannerAdSample")}
        />
      </View>
      <View style={styles.button}>
        <Button
          title="Interstitial Ad Sample"
          onPress={() => onNavigate("InterstitialAdSample")}
        />
      </View>
      <View style={styles.button}>
        <Button
          title="Reward Ad Sample"
          onPress={() => onNavigate("RewardAdSample")}
        />
      </View>
      <View style={styles.button}>
        <Button
          title="GDPR Sample"
          onPress={() => onNavigate("GDPRSample")}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The sample screens use dark text; keep a light background in dark mode too.
  container: { flex: 1, backgroundColor: "white" },
  home: { flex: 1, alignItems: "center", justifyContent: "center" },
  button: { paddingTop: 5, paddingBottom: 5 },
});
