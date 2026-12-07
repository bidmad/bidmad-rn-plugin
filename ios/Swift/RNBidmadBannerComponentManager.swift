import UIKit
import React
import OpenBiddingHelper

// public: the RCT_EXTERN_MODULE category in the BidmadRnPlugin (Objective-C) target links against this
// class. An internal class is a hidden symbol, which a Release build makes local, and the link fails.
@objcMembers
@objc(RNBidmadBannerComponentManager)
public class RNBidmadBannerComponentManager: RCTViewManager {

    public override func view() -> (RNBidmadBannerComponent) {
        RNBidmadBannerComponent()
    }

    public override static func requiresMainQueueSetup() -> Bool {
        return false
    }

    func load(_ reactTag: NSNumber) {
        DispatchQueue.main.async { [weak self] in
            // In bridgeless mode `bridge` is RN's bridge proxy, whose view lookup returns the banner
            // itself rather than the New Architecture wrapper view around it.
            guard let view = self?.bridge?.uiManager?.view(forReactTag: reactTag) as? RNBidmadBannerComponent else {
                return
            }

            view.load()
        }
    }
}

/// Hosts a BidmadBannerAd. The ad is created once the view is in a window and has a zone ID,
/// loads right away (and refreshes on the zone's interval), and is removed with the view.
@objcMembers
public class RNBidmadBannerComponent: UIView, BidmadBannerAdDelegate {

    var zoneId: String? {
        didSet {
            guard zoneId != oldValue else {
                return
            }
            removeAd()
            createAdIfPossible()
        }
    }

    var onLoad: RCTDirectEventBlock?
    var onLoadFail: RCTDirectEventBlock?
    var onClickHandler: RCTDirectEventBlock?

    private var bannerAd: BidmadBannerAd?

    public override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = .clear
    }

    public required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    public override func didMoveToWindow() {
        super.didMoveToWindow()
        createAdIfPossible()
    }

    public override func removeFromSuperview() {
        removeAd()
        super.removeFromSuperview()
    }

    /// Called by RNBidmadBannerController.load(): passes the request to the SDK, the same as a native
    /// app calling `BidmadBannerAd.load()`. The SDK ignores it while an ad is loaded; a loaded banner
    /// refreshes on the zone's interval.
    func load() {
        if let bannerAd = bannerAd {
            bannerAd.load()
        } else {
            createAdIfPossible()
        }
    }

    private func createAdIfPossible() {
        guard bannerAd == nil,
              let zoneId = zoneId, !zoneId.isEmpty,
              let viewController = reactViewController() ?? window?.rootViewController else {
            return
        }

        // The React view controller hosting the banner, so click-throughs present correctly inside
        // a Modal too; the window's root view controller is busy presenting one.
        let ad = BidmadBannerAd(viewController, containerView: self, zoneID: zoneId)
        ad.delegate = self
        bannerAd = ad
        ad.load()
    }

    private func removeAd() {
        bannerAd?.delegate = nil
        bannerAd?.remove()
        bannerAd = nil
    }

    // MARK: - BidmadBannerAdDelegate

    public func onLoad(bannerAd: BidmadBannerAd, info: BidmadInfo) {
        onLoad?(Self.body(info: info))
    }

    public func onLoadFail(bannerAd: BidmadBannerAd, error: Error) {
        var body: [String: Any] = [:]
        BidmadBridgeEvent.add(error, to: &body)
        onLoadFail?(body)
    }

    public func onClick(bannerAd: BidmadBannerAd, info: BidmadInfo) {
        onClickHandler?(Self.body(info: info))
    }

    private static func body(info: BidmadInfo) -> [String: Any] {
        guard let info = BidmadBridgeEvent.info(info) else {
            return [:]
        }
        return ["info": info]
    }
}
