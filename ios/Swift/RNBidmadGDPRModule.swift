import Foundation
import React
import BidmadSDK

/// Receives one consent instance's callbacks and forwards them with its instance ID.
/// The SDK holds its `consentStatusDelegate` weakly, so the module keeps this object alive.
private final class GDPRConsentListener: NSObject, BIDMADGDPRforGoogleProtocol {
    let instanceId: String
    weak var module: RNBidmadGDPRModule?
    weak var consent: BIDMADGDPRforGoogle?

    init(instanceId: String, module: RNBidmadGDPRModule) {
        self.instanceId = instanceId
        self.module = module
    }

    func onConsentInfoUpdateSuccess() {
        module?.send(action: "onConsentInfoUpdateSuccess", instanceId: instanceId)
    }

    func onConsentInfoUpdateFailure(_ formError: Error) {
        module?.send(action: "onConsentInfoUpdateFailure", instanceId: instanceId, error: formError)
    }

    func onConsentFormLoadSuccess() {
        module?.send(action: "onConsentFormLoadSuccess", instanceId: instanceId)
    }

    func onConsentFormLoadFailure(_ formError: Error) {
        module?.send(action: "onConsentFormLoadFailure", instanceId: instanceId, error: formError)
    }

    func onConsentFormDismissed(_ formError: Error?) {
        module?.send(action: "onConsentFormDismissed", instanceId: instanceId, error: formError)

        // Release the view controller the form was presented from.
        DispatchQueue.main.async { [weak self] in
            self?.consent?.parentViewController = UIViewController()
        }
    }
}

// public: the RCT_EXTERN_MODULE category in the BidmadRnPlugin (Objective-C) target links against this
// class. An internal class is a hidden symbol, which a Release build makes local, and the link fails.
@objcMembers
@objc(RNBidmadGDPRModule)
public class RNBidmadGDPRModule: RCTEventEmitter {
    private static let eventName = "BidmadGDPRCallback"

    // Per module instance, so a JS reload starts clean. Touched on the main queue only.
    private var consents: [String: BIDMADGDPRforGoogle] = [:]
    private var listeners: [String: GDPRConsentListener] = [:]

    public override func supportedEvents() -> [String]! {
        return [Self.eventName]
    }

    public override static func requiresMainQueueSetup() -> Bool {
        return false
    }

    public override static func moduleName() -> String! {
        return "RNBidmadGDPRModule"
    }

    /// Every method runs on the main queue: the consent form is UI, and the instances are shared
    /// with the SDK callbacks.
    public override var methodQueue: DispatchQueue {
        return DispatchQueue.main
    }

    func createInstance(resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        let instanceId = UUID().uuidString
        let consent = BIDMADGDPRforGoogle(UIViewController())
        let listener = GDPRConsentListener(instanceId: instanceId, module: self)
        listener.consent = consent
        consent.consentStatusDelegate = listener

        consents[instanceId] = consent
        listeners[instanceId] = listener
        resolve(instanceId)
    }

    func setDebug(instanceId: String, testDeviceId: String, isEEA: Bool, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        consents[instanceId]?.setDebug(testDeviceId, isTestEurope: isEEA)
        resolve(nil)
    }

    func requestConsentInfoUpdate(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        consents[instanceId]?.requestConsentInfoUpdate()
        resolve(nil)
    }

    func isConsentFormAvailable(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        resolve(consents[instanceId]?.isConsentFormAvailable() ?? false)
    }

    func loadForm(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        consents[instanceId]?.loadForm()
        resolve(nil)
    }

    func getConsentStatus(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        let status = consents[instanceId]?.getConsentStatus() ?? .unknown
        resolve(NSNumber(value: status.rawValue))
    }

    func reset(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        consents[instanceId]?.reset()
        resolve(nil)
    }

    func showForm(instanceId: String, resolver resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
        if let consent = consents[instanceId] {
            consent.parentViewController = BIDMADUtil.topMostController() ?? UIViewController()
            consent.showForm()
        }
        resolve(nil)
    }

    func disposeInstance(instanceId: String) {
        consents.removeValue(forKey: instanceId)
        listeners.removeValue(forKey: instanceId)
    }

    fileprivate func send(action: String, instanceId: String, error: Error? = nil) {
        var body: [String: Any] = [
            "instanceId": instanceId,
            "action": action,
        ]
        BidmadBridgeEvent.add(error, to: &body)
        sendEvent(withName: Self.eventName, body: body)
    }
}
