import Foundation
import BidmadSDK

/// Builds the payloads the bridge modules send to JS, in the same shape on iOS and Android.
enum BidmadBridgeEvent {
    /// The SDK's ad info, with the keys the Flutter plugin uses as well: adNetworkName, adType,
    /// zoneId, vpc, vpi and, for banners, requestedBannerAdWidth/Height and loadedBannerAdWidth/Height.
    static func info(_ info: BidmadInfo?) -> [String: Any]? {
        guard let args = info?.flutterArgs as? [String: Any], !args.isEmpty else {
            return nil
        }
        return args
    }

    /// Adds the SDK's error message and code to an event body.
    static func add(_ error: Error?, to body: inout [String: Any]) {
        guard let error = error else {
            return
        }
        body["error"] = error.localizedDescription
        body["errorCode"] = (error as NSError).code
    }

    /// Adds a bridge-side message (no SDK error code) to an event body.
    static func add(message: String, to body: inout [String: Any]) {
        body["error"] = message
    }
}
