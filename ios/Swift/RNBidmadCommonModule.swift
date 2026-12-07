import Foundation
import React
import OpenBiddingHelper

// public: the RCT_EXTERN_MODULE category in the BidmadRnPlugin (Objective-C) target links against this
// class. An internal class is a hidden symbol, which a Release build makes local, and the link fails.
@objcMembers
@objc(RNBidmadCommonModule)
public class RNBidmadCommonModule: NSObject, RCTBridgeModule {

    public static func requiresMainQueueSetup() -> Bool {
        return false
    }

    public static func moduleName() -> String! {
        return "RNBidmadCommonModule"
    }

    func initializeSdk(appDomain: String,
                       resolver resolve: @escaping RCTPromiseResolveBlock,
                       rejecter reject: @escaping RCTPromiseRejectBlock) {
      BIDMADSetting.sharedInstance().initializeSdk(withDomain: appDomain, platform: "reactnative") { success in
        resolve(success)
      }
    }

    func reqAdTrackingAuthorization(resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        BidmadCommon.reqAdTrackingAuthorization { status in
            resolve(status.rawValue)
        }
    }

    func set(isChildDirectedAds: Bool, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        BidmadCommon.setIsChildDirectedAds(isChildDirectedAds)
        resolve(nil);
    }

    func isChildDirectedTreatment(resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        guard let isChildDirectedAds = BidmadCommon.isChildDirectedTreatment() else {
            resolve(nil)
            return
        }

        resolve(isChildDirectedAds.boolValue)
    }

    func set(isDebug: Bool, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        BidmadCommon.setIsDebug(isDebug)
        resolve(nil)
    }

    func isDebug(resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        resolve(BidmadCommon.isDebug())
    }

    func set(testDeviceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        BidmadCommon.setTestDeviceId(testDeviceId)
        resolve(nil)
    }

    func testDeviceId(resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        resolve(BidmadCommon.testDeviceId())
    }

    func set(cuid: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        BidmadCommon.setCuid(cuid)
        resolve(nil)
    }

    func cuid(resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        resolve(BidmadCommon.cuid())
    }

    func set(useServerSideCallback: Bool, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        BidmadCommon.setUseServerSideCallback(useServerSideCallback)
        resolve(nil)
    }

    func useServerSideCallback(resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        resolve(BidmadCommon.useServerSideCallback())
    }
}
