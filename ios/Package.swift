// swift-tools-version: 5.9
//
// bidmad-rn-plugin for React Native's Swift Package Manager mode (React Native 0.89+,
// `npx react-native spm`). React Native's autolinker uses this hand-written manifest as is
// and references it through a symlink at
// <app>/ios/build/generated/autolinking/libs/BidmadRnPlugin; SwiftPM resolves the relative
// React paths below against that symlink (React Native's default local mode).
// The package and product name must equal `swiftpmConfig.name` in package.json.
//
// The Bidmad versions are exact pins and equal the gold-standard set in
// https://github.com/bidmad/Bidmad-iOS/blob/main/BidmadPackages/Package.swift.
// SwiftPM links every product here into the app, so apps add no Bidmad packages themselves.
import PackageDescription

let bidmadCore: Version = "7.2.0"

let bidmadAdapters: [(repository: String, version: Version, products: [String])] = [
    ("BidmadGoogleAdMobAdapter-SPM",      "7.2.0+13.11.0",         ["BidmadGoogleAdMobAdapter"]),
    ("BidmadGoogleAdManagerAdapter-SPM",  "7.2.0+13.11.0",         ["BidmadGoogleAdManagerAdapter"]),
    ("BidmadAppLovinAdapter-SPM",         "7.2.0+13.7.0",          ["BidmadAppLovinAdapter"]),
    ("BidmadUnityAdsAdapter-SPM",         "7.2.0+4.21.0",          ["BidmadUnityAdsAdapter"]),
    ("BidmadPangleAdapter-SPM",           "7.2.0+8.4.0-release.7", ["BidmadPangleAdapter"]),
    ("BidmadFyberAdapter-SPM",            "7.2.0+8.5.1",           ["BidmadFyberAdapter"]),
    ("BidmadVungleAdapter-SPM",           "7.2.0+7.7.8",           ["BidmadVungleAdapter"]),
    ("BidmadTeadsAdapter-SPM",            "7.2.0+6.1.0",           ["BidmadTeadsAdapter"]),
    ("BidmadAdFitAdapter-SPM",            "7.2.0+3.18.3",          ["BidmadAdFitAdapter"]),
    ("BidmadAdpieAdapter-SPM",            "7.2.0+1.6.16",          ["BidmadAdpieAdapter"]),
    ("BidmadTaboolaAdapter-SPM",          "7.2.0+3.9.12",          ["BidmadTaboolaAdapter"]),
    ("BidmadPremiumAdsGoogleAdapter-SPM", "7.2.0+1.0.6",           ["BidmadPremiumAdsGoogleAdapter"]),
    ("BidmadMobwithAdapter-SPM",          "7.2.0",                 ["BidmadMobwithAdapter"]),
    ("BidmadORTBAdapter-SPM",             "7.2.0",                 ["BidmadORTBAdapter"]),
    ("BidmadPartnersAdMobBidding-SPM",    "7.2.0",                 ["BidmadPartnersAdMobBidding", "BidmadPartnersAdMobBiddingDynamicSDKs"]),
]

let reactProducts: [Target.Dependency] = [
    .product(name: "ReactHeaders", package: "ReactNative"),
    .product(name: "ReactNativeHeaders", package: "ReactNative"),
    .product(name: "ReactNativeDependenciesHeaders", package: "ReactNative"),
]

let packageDependencies: [Package.Dependency] = [
    .package(name: "ReactNative", path: "../../../../xcframeworks"),
    .package(name: "React-GeneratedCode", path: "../../../ios"),
    .package(url: "https://github.com/bidmad/BidmadSDK-SPM.git", exact: bidmadCore),
] + bidmadAdapters.map { entry -> Package.Dependency in
    .package(url: "https://github.com/bidmad/\(entry.repository).git", exact: entry.version)
}

let bidmadProducts: [Target.Dependency] = [
    .product(name: "BidmadSDK", package: "BidmadSDK-SPM"),
    .product(name: "OpenBiddingHelper", package: "BidmadSDK-SPM"),
    .product(name: "BidmadGoogleGDPRAdapter", package: "BidmadSDK-SPM"),
] + bidmadAdapters.flatMap { entry -> [Target.Dependency] in
    entry.products.map { product -> Target.Dependency in .product(name: product, package: entry.repository) }
}

let objcTargetDependencies: [Target.Dependency] = [
    "BidmadRnPluginSwift",
    .product(name: "ReactAppHeaders", package: "React-GeneratedCode"),
]

let package = Package(
    name: "BidmadRnPlugin",
    platforms: [.iOS("15.0")],
    products: [
        .library(name: "BidmadRnPlugin", targets: ["BidmadRnPlugin", "BidmadRnPluginSwift"]),
    ],
    dependencies: packageDependencies,
    targets: [
        // The bridge modules and the banner view (Swift). SwiftPM cannot mix Swift and
        // Objective-C in one target, so the React Native registrations live in BidmadRnPlugin.
        .target(
            name: "BidmadRnPluginSwift",
            dependencies: reactProducts + bidmadProducts,
            path: "Swift"
        ),
        // RCT_EXTERN_MODULE declarations that register the Swift classes with React Native.
        .target(
            name: "BidmadRnPlugin",
            dependencies: objcTargetDependencies + reactProducts,
            path: "ObjC",
            publicHeadersPath: "include"
        ),
    ]
)
