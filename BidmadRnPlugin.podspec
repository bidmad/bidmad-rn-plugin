require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

# From 0.11.0, bidmad-rn-plugin supports React Native's Swift Package Manager mode only
# (React Native 0.89 or later): BidmadSDK 7.2.0 and later are not published to CocoaPods.
# React Native's SPM autolinking needs a podspec in the package but never evaluates it
# (the iOS sources are built from ios/Package.swift). CocoaPods evaluates it and stops
# `pod install` with instructions instead of building an app without Bidmad.
Pod::Spec.new do |s|
  s.name         = "BidmadRnPlugin"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = package["license"]
  s.authors      = package["author"]
  s.platforms    = { :ios => "15.0" }
  s.source       = { :git => "https://github.com/bidmad/bidmad-rn-plugin.git", :tag => "#{s.version}" }

  raise Pod::Informative, <<~MESSAGE
    bidmad-rn-plugin #{s.version} supports React Native's Swift Package Manager mode only (React Native 0.89 or later).
    BidmadSDK 7.2.0 and later are not published to CocoaPods. Move the app to Swift Package Manager:
      npx react-native spm add --deintegrate
    The plugin's Swift package brings BidmadSDK and the ad network adapters; remove every pod 'Bidmad*' line from ios/Podfile.
  MESSAGE
end
