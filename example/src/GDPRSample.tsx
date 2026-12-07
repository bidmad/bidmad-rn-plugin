import React, { useEffect, useRef, useState } from "react";
import { View, Text, Button } from "react-native";
import { RNBidmadGDPR, RNBidmadUMPStatus } from "bidmad-rn-plugin";

// Leave empty to use the device's real region. To simulate the EEA on a physical device, put the
// test device ID printed by Google's User Messaging Platform in the console here.
const TEST_DEVICE_ID = "";

function GDPRSample() {
  const [receivedCallback, showCallback] = useState("NOTHING");
  // Shows the latest callback and logs every one, so the full sequence is in the console.
  const setReceivedCallback = (text: string) => {
    console.log(`[GDPR] ${text}`);
    showCallback(text);
  };
  const [status, setStatus] = useState("-");
  const gdpr = useRef<RNBidmadGDPR | null>(null);

  const refreshStatus = async () => {
    const consentStatus = await gdpr.current?.getConsentStatus();
    setStatus(consentStatus === undefined ? "-" : RNBidmadUMPStatus[consentStatus] ?? String(consentStatus));
  };

  useEffect(() => {
    let disposed = false;

    RNBidmadGDPR.create()
      .then(async (instance) => {
        if (disposed) {
          instance?.dispose();
          return;
        }
        instance?.setCallbacks({
          onConsentInfoUpdateSuccess: () => {
            setReceivedCallback("INFO UPDATE SUCCESS");
            refreshStatus();
          },
          onConsentInfoUpdateFailure: (error) => setReceivedCallback(`INFO UPDATE FAIL ${error}`),
          onConsentFormLoadSuccess: () => setReceivedCallback("FORM LOAD SUCCESS"),
          onConsentFormLoadFailure: (error) => setReceivedCallback(`FORM LOAD FAIL ${error}`),
          onConsentFormDismissed: (error) => {
            setReceivedCallback(error === null ? "FORM DISMISSED" : `FORM DISMISSED ${error}`);
            refreshStatus();
          },
        });
        gdpr.current = instance;
        // Simulate the EEA so the consent form is required.
        await instance?.setDebug(TEST_DEVICE_ID, true);
        await refreshStatus();
      })
      .catch((error) => setReceivedCallback(`CREATE FAIL ${error}`));

    return () => {
      disposed = true;
      gdpr.current?.dispose();
      gdpr.current = null;
    };
  }, []);

  const run = (action: () => Promise<void> | undefined) => () => {
    action()?.catch((error) => setReceivedCallback(`ERROR ${error}`));
  };

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "black" }}>Received callbacks: {receivedCallback}</Text>
      <Text style={{ color: "black" }}>Consent status: {status}</Text>
      <View style={{ paddingTop: 5, paddingBottom: 5 }}>
        <Button title="request info" onPress={run(() => gdpr.current?.requestConsentInfoUpdate())} />
      </View>
      <View style={{ paddingTop: 5, paddingBottom: 5 }}>
        <Button title="load form" onPress={run(() => gdpr.current?.loadForm())} />
      </View>
      <View style={{ paddingTop: 5, paddingBottom: 5 }}>
        <Button title="show form" onPress={run(() => gdpr.current?.showForm())} />
      </View>
      <View style={{ paddingTop: 5, paddingBottom: 5 }}>
        <Button
          title="reset"
          onPress={run(async () => {
            await gdpr.current?.reset();
            await refreshStatus();
          })}
        />
      </View>
    </View>
  );
}

export default GDPRSample;
