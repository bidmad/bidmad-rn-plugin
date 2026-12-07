import Foundation
import React
import OpenBiddingHelper

/// Receives one instance's callbacks and forwards them to JS with its instance ID. The plugin
/// passes every SDK callback through unchanged, including those of the SDK's automatic reload
/// after a show, so apps see what a native app's delegate sees.
private final class RewardListener: NSObject, BIDMADOpenBiddingRewardVideoDelegate {
    let instanceId: String
    weak var module: RNBidmadRewardModule?

    init(instanceId: String, module: RNBidmadRewardModule) {
        self.instanceId = instanceId
        self.module = module
    }

    func onLoadAd(_ bidmadAd: OpenBiddingRewardVideo, info: BidmadInfo) {
        module?.send("onRewardLoad", instanceId, info: info)
    }

    func onLoadFailAd(_ bidmadAd: OpenBiddingRewardVideo, error: Error) {
        module?.send("onRewardLoadFail", instanceId, error: error)
    }

    func onShowAd(_ bidmadAd: OpenBiddingRewardVideo, info: BidmadInfo) {
        module?.send("onRewardShow", instanceId, info: info)
    }

    func onShowFailAd(_ bidmadAd: OpenBiddingRewardVideo, info: BidmadInfo, error: Error) {
        module?.send("onRewardShowFail", instanceId, info: info, error: error)
    }

    func onSkipAd(_ bidmadAd: OpenBiddingRewardVideo, info: BidmadInfo) {
        module?.send("onRewardSkip", instanceId, info: info)
    }

    func onCompleteAd(_ bidmadAd: OpenBiddingRewardVideo, info: BidmadInfo) {
        module?.send("onRewardComplete", instanceId, info: info)
    }

    func onClickAd(_ bidmadAd: OpenBiddingRewardVideo, info: BidmadInfo) {
        module?.send("onRewardClick", instanceId, info: info)
    }

    func onCloseAd(_ bidmadAd: OpenBiddingRewardVideo, info: BidmadInfo) {
        module?.send("onRewardClose", instanceId, info: info)
    }
}

// public: the RCT_EXTERN_MODULE category in the BidmadRnPlugin (Objective-C) target links against this
// class. An internal class is a hidden symbol, which a Release build makes local, and the link fails.
@objcMembers
@objc(RNBidmadRewardModule)
public class RNBidmadRewardModule: RCTEventEmitter {

    private static let eventName = "BidmadRewardCallback"

    // Per module instance, so a JS reload starts clean. Touched on the main queue only.
    // The SDK holds its delegate weakly, so the listeners are kept here.
    private var ads: [String: BidmadRewardAd] = [:]
    private var listeners: [String: RewardListener] = [:]

    public override func supportedEvents() -> [String]! {
        return [Self.eventName]
    }

    public override static func requiresMainQueueSetup() -> Bool {
        return false
    }

    public override static func moduleName() -> String! {
        return "RNBidmadRewardModule"
    }

    /// Every method runs on the main queue: presenting an ad needs it, and the instances are
    /// shared with the SDK callbacks.
    public override var methodQueue: DispatchQueue {
        return DispatchQueue.main
    }

    /// The native `BidmadRewardAd`, as the Bidmad iOS guide uses it.
    func createInstance(zoneId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        let instanceId = UUID().uuidString
        let ad = BidmadRewardAd(zoneID: zoneId)
        let listener = RewardListener(instanceId: instanceId, module: self)
        ad.delegate = listener
        ads[instanceId] = ad
        listeners[instanceId] = listener
        resolve(instanceId)
    }

    func load(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        ads[instanceId]?.load()
        resolve(nil)
    }

    /// As natively: shows a loaded ad; without one, the SDK starts loading instead.
    func show(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        if let ad = ads[instanceId] {
            if let viewController = BIDMADUtil.topMostController() {
                ad.show(on: viewController)
            } else {
                send("onRewardShowFail", instanceId, message: "No view controller to present the ad on.")
            }
        }
        resolve(nil)
    }

    func isLoaded(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        resolve(ads[instanceId]?.isLoaded() ?? false)
    }

    func disposeInstance(instanceId: String) {
        ads.removeValue(forKey: instanceId)?.delegate = nil
        listeners.removeValue(forKey: instanceId)
    }

    fileprivate func send(_ action: String, _ instanceId: String, info: BidmadInfo? = nil, error: Error? = nil, message: String? = nil) {
        var body: [String: Any] = [
            "instanceId": instanceId,
            "action": action,
        ]
        if let info = BidmadBridgeEvent.info(info) {
            body["info"] = info
        }
        BidmadBridgeEvent.add(error, to: &body)
        if let message = message {
            BidmadBridgeEvent.add(message: message, to: &body)
        }
        sendEvent(withName: Self.eventName, body: body)
    }
}
